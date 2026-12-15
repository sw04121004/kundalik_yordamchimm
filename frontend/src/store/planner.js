import { defineStore } from 'pinia'
import api from '../api/axios'
import { extractErrorMessage } from '../api/errors'
import { useAuthStore } from './auth'
import {
  getTaskTriggerTimestamp,
  getTaskStatus,
  isTaskDue,
  isTaskAlreadyNotified,
  markTaskNotified,
  clearTaskNotified,
  clearAllNotifiedForUser,
} from '../utils/plannerReminders'

function todayISO() {
  const d = new Date()
  const offset = d.getTimezoneOffset()
  const local = new Date(d.getTime() - offset * 60 * 1000)
  return local.toISOString().slice(0, 10)
}

function getReminderPrefKey(userId) {
  return `qulay_reminders_enabled_${userId || 'guest'}`
}

function readReminderPref(userId) {
  try {
    return localStorage.getItem(getReminderPrefKey(userId)) === 'true'
  } catch {
    return false
  }
}

function writeReminderPref(userId, enabled) {
  try {
    localStorage.setItem(getReminderPrefKey(userId), String(!!enabled))
  } catch {}
}

let reminderInterval = null
let titleBlinkInterval = null
let visibilityHandler = null
let focusHandler = null
let originalTitle = typeof document !== 'undefined' ? document.title : 'Qulay.uz'

function playReminderBeep() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return
    const ctx = new AudioContextClass()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(587.33, ctx.currentTime) // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12) // A5
    gain.gain.setValueAtTime(0.18, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.45)
  } catch {}
}

function startTitleBlink(message) {
  if (typeof document === 'undefined' || titleBlinkInterval) return
  originalTitle = document.title
  let isAlt = false
  titleBlinkInterval = setInterval(() => {
    document.title = isAlt ? `⏰ ${message}` : originalTitle
    isAlt = !isAlt
  }, 1000)
}

function stopTitleBlink() {
  if (titleBlinkInterval) {
    clearInterval(titleBlinkInterval)
    titleBlinkInterval = null
    if (typeof document !== 'undefined') {
      document.title = originalTitle
    }
  }
}

export const usePlannerStore = defineStore('planner', {
  state: () => ({
    tasks: [], // full list
    todayTasks: [], // just today's
    loading: false,
    error: '',
    remindersEnabled: false,
    notificationsStarted: false,
    activeReminder: null, // task object for active modal/toast
    overdueSummaryCount: 0,
    notificationPermission: typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
  }),

  getters: {
    todayDone: (state) => state.todayTasks.filter((t) => t.is_done).length,
    todayTotal: (state) => state.todayTasks.length,
    todayPercent: (state) => {
      if (!state.todayTasks.length) return 0
      const done = state.todayTasks.filter((t) => t.is_done).length
      return Math.round((done / state.todayTasks.length) * 100)
    },
    totalCount: (state) => state.tasks.length,
    totalDone: (state) => state.tasks.filter((t) => t.is_done).length,
    totalPercent: (state) => {
      if (!state.tasks.length) return 0
      const done = state.tasks.filter((t) => t.is_done).length
      return Math.round((done / state.tasks.length) * 100)
    },
    sortedTasks: (state) => {
      return [...state.tasks].sort((a, b) => {
        if (a.is_done !== b.is_done) return a.is_done ? 1 : -1
        if (a.due_date && b.due_date) {
          if (a.due_date !== b.due_date) return a.due_date.localeCompare(b.due_date)
          return (a.due_time || '').localeCompare(b.due_time || '')
        }
        if (a.due_date) return -1
        if (b.due_date) return 1
        return 0
      })
    },
    overdueTasks: (state) => {
      const now = Date.now()
      return state.tasks.filter(t => getTaskStatus(t, now) === 'overdue')
    },
    approachingTasks: (state) => {
      const now = Date.now()
      return state.tasks.filter(t => getTaskStatus(t, now) === 'approaching')
    },
  },

  actions: {
    syncRemindersForUser(userId) {
      if (!userId) {
        this.remindersEnabled = false
        this.stopNotifications()
        return
      }
      if (typeof window !== 'undefined' && 'Notification' in window) {
        this.notificationPermission = Notification.permission
      }
      const enabled = readReminderPref(userId)
      this.remindersEnabled = enabled
      if (enabled) {
        this.startNotifications()
      } else {
        this.stopNotifications()
      }
    },

    async enableReminders() {
      const auth = useAuthStore()
      const userId = auth.user?.id
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        await this.requestNotificationPermission()
      }
      this.remindersEnabled = true
      if (userId) writeReminderPref(userId, true)
      this.startNotifications()
      this.checkReminders()
    },

    disableReminders() {
      const auth = useAuthStore()
      const userId = auth.user?.id
      this.remindersEnabled = false
      if (userId) writeReminderPref(userId, false)
      this.stopNotifications()
    },

    async toggleReminders() {
      if (this.remindersEnabled) {
        this.disableReminders()
      } else {
        await this.enableReminders()
      }
    },

    triggerTestReminder(title = 'Sinov eslatmasi') {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      const fakeTask = {
        id: 'test-reminder',
        title,
        due_date: todayISO(),
        due_time: `${hh}:${mm}:00`,
        is_done: false,
        isTest: true,
      }
      this.activeReminder = fakeTask
      playReminderBeep()
      startTitleBlink(title)
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          const notif = new Notification('Qulay.uz — Reja eslatmasi', {
            body: title,
            icon: '/favicon.ico',
            tag: 'task-test-reminder',
          })
          notif.onclick = () => {
            window.focus()
            notif.close()
          }
        } catch {}
      }
    },

    async fetchTasks() {
      this.loading = true
      try {
        const { data } = await api.get('/planner/tasks/')
        this.tasks = data
        this.todayTasks = data.filter(t => t.due_date === todayISO())
        this.checkOverdueSummary()
      } catch (error) {
        console.error('Vazifalarni yuklashda xatolik:', error)
      } finally {
        this.loading = false
      }
    },

    async fetchToday() {
      try {
        const { data } = await api.get('/planner/tasks/', { params: { date: todayISO() } })
        this.todayTasks = data
      } catch (error) {
        console.error('Bugungi rejani yuklashda xatolik:', error)
      }
    },

    async createTask(payload) {
      this.error = ''
      try {
        const { data } = await api.post('/planner/tasks/', payload)
        this.tasks.unshift(data)
        if (payload.due_date === todayISO()) this.todayTasks.push(data)
        this.checkOverdueSummary()
        return { success: true }
      } catch (error) {
        const message = extractErrorMessage(error, "Vazifa qo'shib bo'lmadi.")
        this.error = message
        return { success: false, message }
      }
    },

    async toggleTask(task) {
      if (task?.isTest) {
        this.dismissReminder()
        return
      }
      try {
        const { data } = await api.patch(`/planner/tasks/${task.id}/`, { is_done: !task.is_done })
        const applyUpdate = (list) => {
          const idx = list.findIndex((t) => t.id === task.id)
          if (idx !== -1) list.splice(idx, 1, data)
        }
        applyUpdate(this.tasks)
        applyUpdate(this.todayTasks)
        this.checkOverdueSummary()

        if (data.is_done && this.activeReminder?.id === task.id) {
          this.dismissReminder()
        }
        if (!data.is_done) {
          const auth = useAuthStore()
          clearTaskNotified(auth.user?.id, task.id)
        }
      } catch (error) {
        console.error('Vazifani yangilashda xatolik:', error)
      }
    },

    async deleteTask(id) {
      try {
        await api.delete(`/planner/tasks/${id}/`)
        this.tasks = this.tasks.filter((t) => t.id !== id)
        this.todayTasks = this.todayTasks.filter((t) => t.id !== id)
        this.checkOverdueSummary()
        if (this.activeReminder?.id === id) {
          this.dismissReminder()
        }
      } catch (error) {
        console.error("Vazifani o'chirishda xatolik:", error)
      }
    },

    async snoozeTask(task, minutes = 10) {
      if (task?.isTest) {
        this.dismissReminder()
        return
      }
      const now = new Date(Date.now() + minutes * 60 * 1000)
      const offset = now.getTimezoneOffset()
      const local = new Date(now.getTime() - offset * 60 * 1000)
      const newDate = local.toISOString().slice(0, 10)
      const newTime = local.toTimeString().slice(0, 5)

      try {
        const { data } = await api.patch(`/planner/tasks/${task.id}/`, {
          due_date: newDate,
          due_time: newTime,
        })
        const applyUpdate = (list) => {
          const idx = list.findIndex((t) => t.id === task.id)
          if (idx !== -1) list.splice(idx, 1, data)
        }
        applyUpdate(this.tasks)
        applyUpdate(this.todayTasks)
        this.checkOverdueSummary()
      } catch (e) {
        console.error('Kechiktirishda xatolik:', e)
      } finally {
        this.dismissReminder()
      }
    },

    dismissReminder() {
      this.activeReminder = null
      stopTitleBlink()
    },

    clearOverdueSummary() {
      this.overdueSummaryCount = 0
    },

    async requestNotificationPermission() {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        this.notificationPermission = 'unsupported'
        return 'unsupported'
      }
      try {
        const res = await Notification.requestPermission()
        this.notificationPermission = res
        return res
      } catch {
        this.notificationPermission = Notification.permission
        return Notification.permission
      }
    },

    checkOverdueSummary() {
      if (!this.remindersEnabled) {
        this.overdueSummaryCount = 0
        return
      }
      const now = Date.now()
      const count = this.tasks.filter(t => !t.is_done && getTaskStatus(t, now) === 'overdue').length
      this.overdueSummaryCount = count
    },

    checkReminders() {
      if (!this.remindersEnabled) return
      const nowMs = Date.now()
      const auth = useAuthStore()
      const userId = auth.user?.id

      this.checkOverdueSummary()

      for (const task of this.tasks) {
        if (task.is_done) continue
        const triggerMs = getTaskTriggerTimestamp(task)
        if (!triggerMs) continue

        if (isTaskDue(task, nowMs)) {
          if (!isTaskAlreadyNotified(userId, task.id, triggerMs)) {
            markTaskNotified(userId, task.id, triggerMs)
            this.activeReminder = task
            playReminderBeep()
            startTitleBlink(task.title)

            if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
              try {
                const notif = new Notification('Qulay.uz — Reja eslatmasi', {
                  body: task.title,
                  icon: '/favicon.ico',
                  tag: `task-${task.id}`,
                })
                notif.onclick = () => {
                  window.focus()
                  notif.close()
                }
              } catch {}
            }
            break
          }
        }
      }
    },

    clearNotifiedStorage() {
      const auth = useAuthStore()
      clearAllNotifiedForUser(auth.user?.id)
      this.activeReminder = null
      stopTitleBlink()
    },

    stopNotifications() {
      this.notificationsStarted = false
      if (reminderInterval) {
        clearInterval(reminderInterval)
        reminderInterval = null
      }
      if (typeof window !== 'undefined') {
        if (visibilityHandler) {
          window.removeEventListener('visibilitychange', visibilityHandler)
          visibilityHandler = null
        }
        if (focusHandler) {
          window.removeEventListener('focus', focusHandler)
          focusHandler = null
        }
      }
      this.activeReminder = null
      this.overdueSummaryCount = 0
      stopTitleBlink()
    },

    startNotifications() {
      if (!this.remindersEnabled || this.notificationsStarted) return
      this.notificationsStarted = true

      let pollCounter = 0
      if (!reminderInterval) {
        reminderInterval = setInterval(() => {
          if (!this.remindersEnabled) return
          this.checkReminders()
          pollCounter++
          if (pollCounter >= 4) {
            pollCounter = 0
            const auth = useAuthStore()
            if (auth.isAuthenticated) {
              this.fetchTasks()
            }
          }
        }, 15000)
      }

      if (typeof window !== 'undefined') {
        if (!visibilityHandler) {
          visibilityHandler = () => {
            if (document.visibilityState === 'visible' && this.remindersEnabled) {
              const auth = useAuthStore()
              if (auth.isAuthenticated) {
                this.fetchTasks().then(() => this.checkReminders())
              } else {
                this.checkReminders()
              }
            }
          }
          window.addEventListener('visibilitychange', visibilityHandler)
        }
        if (!focusHandler) {
          focusHandler = () => {
            if (this.remindersEnabled) this.checkReminders()
          }
          window.addEventListener('focus', focusHandler)
        }
      }

      this.checkReminders()
    },
  },
})
