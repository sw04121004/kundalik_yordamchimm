<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useServicesStore } from '../store/services'
import { useAiStore, PURPOSES } from '../store/ai'
import { useAuthStore } from '../store/auth'
import { usePlannerStore } from '../store/planner'
import { getTaskStatus } from '../utils/plannerReminders'
import AppHeader from '../components/AppHeader.vue'
import ServiceCard from '../components/ServiceCard.vue'
import AnimatedSticker from '../components/AnimatedSticker.vue'
import api from '../api/axios'
import { Bot, CalendarDays, CloudSun, Layers, Search, Star } from 'lucide-vue-next'
import { useI18n } from '../i18n'

const servicesStore = useServicesStore()
const aiStore = useAiStore()
const auth = useAuthStore()
const planner = usePlannerStore()
const { t, language, locale } = useI18n()
const search = ref('')
const todayExpenses = ref(null)
const displayedExpenses = ref(0)
const expensesLoading = ref(true)
let expenseAnimationFrame

watch(todayExpenses, (value) => {
  cancelAnimationFrame(expenseAnimationFrame)
  if (value === null) return
  const from = displayedExpenses.value
  const startedAt = performance.now()
  const duration = 240
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion) {
    displayedExpenses.value = value
    return
  }
  const tick = (now) => {
    const progress = Math.min((now - startedAt) / duration, 1)
    displayedExpenses.value = Math.round(from + (value - from) * progress)
    if (progress < 1) expenseAnimationFrame = requestAnimationFrame(tick)
  }
  expenseAnimationFrame = requestAnimationFrame(tick)
})

function todayISO() {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

async function fetchTodayExpenses() {
  expensesLoading.value = true
  try {
    const { data } = await api.get('/transactions/', { params: { date: todayISO() } })
    todayExpenses.value = data
      .filter((transaction) => transaction.type === 'expense')
      .reduce((total, transaction) => total + Number(transaction.amount), 0)
  } catch {
    todayExpenses.value = null
  } finally {
    expensesLoading.value = false
  }
}

function handleFinanceUpdate() {
  fetchTodayExpenses()
}

onMounted(() => {
  servicesStore.fetchCategories()
  servicesStore.fetchFavorites()
  aiStore.fetchConversations()
  planner.fetchTasks()
  fetchTodayExpenses()
  window.addEventListener('finance-transactions-updated', handleFinanceUpdate)
})

onUnmounted(() => {
  window.removeEventListener('finance-transactions-updated', handleFinanceUpdate)
  cancelAnimationFrame(expenseAnimationFrame)
})

const greeting = computed(() => {
  const h = new Date().getHours()
  const period = h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3
  const words = {
    uz: ['Xayrli tun', 'Xayrli tong', 'Xayrli kun', 'Xayrli kech'],
    ru: ['Доброй ночи', 'Доброе утро', 'Добрый день', 'Добрый вечер'],
    en: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'],
  }
  const icons = ['🌙', '☀️', '🌤️', '🌇']
  return { icon: icons[period], text: (words[language.value] || words.uz)[period] }
})

const AI_ONLY_SLUGS = new Set(['oshxona-ai', 'uy-ai', 'oqish-ai', 'hujjat-ai'])

const filteredCategories = computed(() => {
  const q = search.value.trim().toLowerCase()
  return servicesStore.categories
    .filter(cat => cat.slug !== 'ob-havo')
    .map(cat => ({
      ...cat,
      services: cat.services.filter(s => {
        if (AI_ONLY_SLUGS.has(s.slug)) return false
        if (!q) return true
        const translatedName = (t(`svc.${s.slug}.name`) || s.name).toLowerCase()
        const translatedDesc = (t(`svc.${s.slug}.desc`) || s.description || '').toLowerCase()
        return s.name.toLowerCase().includes(q) || translatedName.includes(q) || translatedDesc.includes(q)
      }),
    }))
    .filter(cat => cat.services.length > 0)
})

const hasResults = computed(() => filteredCategories.value.some(c => c.services.length > 0))
const isSearching = computed(() => search.value.trim().length > 0)

const favoriteServices = computed(() => servicesStore.favorites.map(f => f.service))
const aiShortcuts = PURPOSES.slice(0, 6)

// Dashboard planner widget shows today's tasks first, or any scheduled/someday tasks (even 1000 years ahead!)
const widgetTasks = computed(() => {
  if (planner.todayTasks.length) return planner.todayTasks
  return planner.sortedTasks
})

const widgetProgress = computed(() => {
  if (planner.todayTotal > 0) {
    return {
      done: planner.todayDone,
      total: planner.todayTotal,
      percent: planner.todayPercent,
      isToday: true,
    }
  }
  return {
    done: planner.totalDone,
    total: planner.totalCount,
    percent: planner.totalPercent,
    isToday: false,
  }
})

function formatTaskDue(d) {
  if (!d) return t('dash.someday')
  const [y, m, day] = d.split('-').map(Number)
  const currentYear = new Date().getFullYear()
  const opts = y !== currentYear
    ? { year: 'numeric', day: 'numeric', month: 'short' }
    : { day: 'numeric', month: 'short' }
  return new Intl.DateTimeFormat(locale(), opts).format(new Date(y, m - 1, day))
}

const timeBasedPrompts = computed(() => {
  const hour = new Date().getHours()
  const lang = ['uz', 'ru', 'en'].includes(language.value) ? language.value : 'uz'
  if (hour >= 6 && hour < 12) {
    const texts = {
      uz: [
        { text: "☀️ Bugungi kunni rejalashtirish", purpose: "general", prompt: "Bugungi kunimni samarali o'tkazish uchun reja tuzishda yordam ber" },
        { text: "🍳 Nonushta g'oyalari", purpose: "kitchen", prompt: "Tez va foydali nonushta uchun retsept tavsiya qil" },
        { text: "💡 Kunlik motivatsiya", purpose: "ideas", prompt: "Bugungi kunim yaxshi o'tishi uchun menga motivatsiya bering" },
        { text: "📅 Vazifalarni tekshirish", purpose: "general", prompt: "Bugun nimalar qilishim kerak?" }
      ],
      ru: [
        { text: "☀️ План на сегодня", purpose: "general", prompt: "Помоги составить эффективный план на сегодня" },
        { text: "🍳 Идеи для завтрака", purpose: "kitchen", prompt: "Посоветуй быстрый и полезный завтрак" },
        { text: "💡 Мотивация на день", purpose: "ideas", prompt: "Дай совет и мотивацию для отличного дня" },
        { text: "📅 Проверить задачи", purpose: "general", prompt: "Что мне нужно сделать сегодня?" }
      ],
      en: [
        { text: "☀️ Plan today", purpose: "general", prompt: "Help me create an effective daily plan for today" },
        { text: "🍳 Breakfast ideas", purpose: "kitchen", prompt: "Suggest a quick and healthy breakfast recipe" },
        { text: "💡 Daily motivation", purpose: "ideas", prompt: "Give me some inspiration and tips for a productive day" },
        { text: "📅 Check tasks", purpose: "general", prompt: "What should I focus on today?" }
      ]
    }
    return texts[lang] || texts.uz
  } else if (hour >= 12 && hour < 18) {
    const texts = {
      uz: [
        { text: "✅ Vazifalar holati", purpose: "general", prompt: "Bugungi ishlarimni tugatishga yordam bering" },
        { text: "🥘 Tushlik uchun g'oya", purpose: "kitchen", prompt: "Tushlik uchun to'yimli va mazali ovqat tavsiya qiling" },
        { text: "💰 Xarajatlarni hisoblash", purpose: "finance", prompt: "Bugungi xarajatlarimni ro'yxatga olishga yordam ber" },
        { text: "🧠 Qisqa tanaffus", purpose: "ideas", prompt: "Ishdan chalg'ib, miyani dam oldirish uchun nima qilsam bo'ladi?" }
      ],
      ru: [
        { text: "✅ Статус задач", purpose: "general", prompt: "Помоги завершить текущие дела на сегодня" },
        { text: "🥘 Идея для обеда", purpose: "kitchen", prompt: "Посоветуй сытный и вкусный обед" },
        { text: "💰 Учёт расходов", purpose: "finance", prompt: "Помоги записать и распределить сегодняшние траты" },
        { text: "🧠 Короткий перерыв", purpose: "ideas", prompt: "Как отвлечься и разгрузить голову во время работы?" }
      ],
      en: [
        { text: "✅ Task progress", purpose: "general", prompt: "Help me finish my tasks for today" },
        { text: "🥘 Lunch idea", purpose: "kitchen", prompt: "Suggest a nutritious and tasty lunch option" },
        { text: "💰 Expense tracking", purpose: "finance", prompt: "Help me organize and log today's expenses" },
        { text: "🧠 Quick break", purpose: "ideas", prompt: "What can I do to take a refreshing mental break?" }
      ]
    }
    return texts[lang] || texts.uz
  } else {
    const texts = {
      uz: [
        { text: "🌙 Kunning sarhisobi", purpose: "general", prompt: "Bugun bajargan ishlarimni sarhisob qilishga yordam ber" },
        { text: "📝 Ertangi kunni rejalashtirish", purpose: "general", prompt: "Ertangi kunimni samarali o'tkazish uchun reja tuzib ber" },
        { text: "🍳 Kechki ovqat menyusi", purpose: "kitchen", prompt: "Uyquga zarar qilmaydigan yengil kechki ovqat uchun retseptlar bering" },
        { text: "📚 Uyqu oldidan qiziqarli fakt", purpose: "study", prompt: "Uxlashdan oldin o'qish uchun qiziqarli va foydali hikoya yoki fakt aytib ber" }
      ],
      ru: [
        { text: "🌙 Итоги дня", purpose: "general", prompt: "Помоги подвести итоги сегодняшнего дня" },
        { text: "📝 План на завтра", purpose: "general", prompt: "Помоги спланировать завтрашний день для максимальной пользы" },
        { text: "🍳 Меню на ужин", purpose: "kitchen", prompt: "Посоветуй лёгкий ужин, который не помешает сну" },
        { text: "📚 Факт перед сном", purpose: "study", prompt: "Расскажи интересный и полезный факт или короткую историю" }
      ],
      en: [
        { text: "🌙 Evening review", purpose: "general", prompt: "Help me summarize and reflect on today's achievements" },
        { text: "📝 Plan for tomorrow", purpose: "general", prompt: "Help me structure tomorrow for a productive day" },
        { text: "🍳 Dinner menu", purpose: "kitchen", prompt: "Suggest a light dinner recipe that won't disrupt sleep" },
        { text: "📚 Bedtime story/fact", purpose: "study", prompt: "Tell me an interesting and educational fact before sleep" }
      ]
    }
    return texts[lang] || texts.uz
  }
})
</script>

<template>
  <div class="dashboard-page relative min-h-screen text-slate-800 dark:text-slate-100 overflow-x-hidden">
    <div class="glow-orb w-80 h-80 -top-20 -left-24 bg-brand-400/15 dark:bg-brand-500/12" aria-hidden="true"></div>
    <div class="glow-orb w-96 h-96 top-40 -right-32 bg-violet-400/12 dark:bg-violet-500/10" style="animation-delay: 2s" aria-hidden="true"></div>

    <div class="relative z-10">
      <AppHeader />
      <main class="max-w-5xl mx-auto px-4 sm:px-6 py-8">

        <!-- Greeting + Search -->
        <section class="mb-10 animate-fadeUp text-center flex flex-col items-center">
          <div class="inline-flex items-center gap-3 mb-3 px-5 py-2.5 rounded-2xl bg-white/85 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 shadow-sm backdrop-blur-md">
            <span class="text-xl animate-wiggle">{{ greeting.icon }}</span>
            <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
              {{ greeting.text }}<span v-if="auth.user?.first_name || auth.user?.username">, {{ auth.user.first_name || auth.user.username }}</span>!
            </h1>
          </div>
          <p class="text-slate-500 dark:text-slate-400 text-sm mb-7 font-medium">{{ t('dash.prompt') }}</p>
          <div class="relative w-full max-w-xl mx-auto">
            <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input v-model="search" type="text" class="input !pl-11 !py-3.5 text-sm shadow-md" :placeholder="t('dash.search')" />
            <transition name="pop">
              <button v-if="search" class="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-all" @click="search=''">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </transition>
          </div>
        </section>

        <!-- Quick Actions -->
        <section v-if="!isSearching" class="mb-10 animate-fadeUp stagger-1">
          <div class="flex items-center gap-2 mb-3.5">
            <span class="w-7 h-7 rounded-lg flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-600 dark:text-brand-300"><Bot class="w-4 h-4" /></span>
            <span class="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{{ t('dash.ask') }}</span>
          </div>
          <div class="flex flex-wrap gap-2">
            <router-link
              v-for="(a,i) in timeBasedPrompts"
              :key="i"
              v-ripple
              :to="{ name: 'ai-assistant', query: { q: a.prompt, p: a.purpose } }"
              class="inline-flex items-center px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 border bg-white/85 dark:bg-white/5 border-slate-200/70 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-brand-400/50 hover:text-brand-700 dark:hover:text-brand-300 hover:bg-brand-50/70 dark:hover:bg-brand-900/20 hover:-translate-y-0.5 shadow-sm backdrop-blur-sm"
            >{{ a.text }}</router-link>
            <router-link
              v-ripple
              :to="{ name: 'weather' }"
              class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 border border-sky-200/70 dark:border-sky-700/40 bg-sky-50/85 dark:bg-sky-900/25 text-sky-800 dark:text-sky-200 hover:-translate-y-0.5 shadow-sm"
            >
              <CloudSun class="w-4 h-4 animate-float" /> {{ t('weather.title') }}
            </router-link>
          </div>
        </section>

        <!-- Mening kunim -->
        <section v-if="!isSearching" class="mb-10 animate-fadeUp stagger-2">
          <div class="flex items-center gap-2 mb-3.5">
            <span class="w-7 h-7 rounded-lg flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-600 dark:text-brand-300"><CalendarDays class="w-4 h-4" /></span>
            <h2 class="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{{ t('dash.myDay') }}</h2>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <!-- Planner Widget -->
            <router-link v-tilt v-ripple :to="{ name: 'planner' }" class="card card-hover-lift card-interactive p-5 group relative overflow-hidden">
              <div class="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-gradient-to-br from-brand-200/35 to-indigo-200/25 dark:from-brand-800/25 dark:to-indigo-900/15 blur-2xl pointer-events-none"></div>
              <div class="flex items-center justify-between mb-4 relative">
                <div class="flex items-center gap-3">
                  <AnimatedSticker name="planner" size="sm" />
                  <div>
                    <p class="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-300 transition-colors">
                      {{ widgetProgress.isToday ? t('dash.plan') : t('dash.allPlans') }}
                    </p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">{{ t('dash.tasks') }}</p>
                  </div>
                </div>
                <span v-if="widgetProgress.total > 0" class="text-xs font-extrabold px-2.5 py-1 rounded-full bg-brand-100/80 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300 border border-brand-200/60 dark:border-brand-700/40">
                  {{ widgetProgress.done }}/{{ widgetProgress.total }} {{ t('dash.done') }}
                </span>
              </div>
              <template v-if="widgetTasks.length > 0">
                <div class="h-1.5 rounded-full overflow-hidden mb-3.5" style="background:rgba(99 120 190/0.10)">
                  <div class="h-full rounded-full transition-all duration-700" style="background:linear-gradient(90deg,rgb(var(--brand-400)),rgb(var(--brand-600)))" :style="{ width: Math.max(widgetProgress.percent, 4) + '%' }"></div>
                </div>
                <ul class="space-y-1.5">
                  <li v-for="task in widgetTasks.slice(0, 3)" :key="task.id" class="flex items-center gap-2 text-sm">
                    <span :class="task.is_done ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'" class="shrink-0">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </span>
                    <span :class="task.is_done ? 'text-slate-400 line-through' : 'text-slate-700 dark:text-slate-300'" class="truncate font-medium">{{ task.title }}</span>
                    <span v-if="!task.is_done && getTaskStatus(task) === 'overdue'" class="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300 shrink-0 ml-auto">{{ t('planner.status.overdue') }}</span>
                    <span v-else-if="!task.is_done && getTaskStatus(task) === 'approaching'" class="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 shrink-0 ml-auto animate-pulse">{{ t('planner.status.approaching') }}</span>
                    <span v-else-if="!widgetProgress.isToday || task.due_date !== todayISO()" class="ml-auto text-[11px] text-slate-400 shrink-0 font-medium">
                      {{ formatTaskDue(task.due_date) }}{{ task.due_time ? ` · ${task.due_time.slice(0, 5)}` : '' }}
                    </span>
                    <span v-else-if="task.due_time" class="ml-auto text-xs text-slate-400 shrink-0 font-mono">{{ task.due_time.slice(0, 5) }}</span>
                  </li>
                </ul>
              </template>
              <p v-else class="text-sm text-slate-400 dark:text-slate-500 py-1">{{ t('dash.noPlan') }}</p>
            </router-link>

            <!-- Finance Widget -->
            <router-link v-tilt v-ripple :to="{ name: 'finance' }" class="card card-hover-lift card-interactive p-5 group relative overflow-hidden">
              <div class="absolute -bottom-8 -left-8 w-28 h-28 rounded-full bg-gradient-to-br from-emerald-200/30 to-teal-200/20 dark:from-emerald-900/20 dark:to-teal-900/15 blur-2xl pointer-events-none"></div>
              <div class="flex items-center justify-between mb-4 relative z-10">
                <div class="flex items-center gap-3">
                  <AnimatedSticker name="finance" size="sm" />
                  <div>
                    <p class="text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{{ t('dash.money') }}</p>
                    <p class="text-xs text-slate-500 dark:text-slate-400">{{ t('dash.budget') }}</p>
                  </div>
                </div>
                <span class="text-[10px] font-extrabold px-2 py-1 rounded-full bg-emerald-100/80 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-700/40 animate-pulse">{{ t('dash.new') }}</span>
              </div>
              <div class="relative z-10 min-h-10 flex items-center">
                <div v-if="expensesLoading" class="h-8 w-36 rounded-xl skeleton-shimmer" :aria-label="t('dash.loading')"></div>
                <p v-else class="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {{ todayExpenses === null ? '—' : new Intl.NumberFormat(locale()).format(displayedExpenses) }}
                  <span class="text-sm font-normal text-slate-500 dark:text-slate-400 ml-1">{{ t('dash.currency') }}</span>
                </p>
              </div>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 relative z-10">{{ t('dash.expenses') }}</p>
            </router-link>
          </div>
        </section>

        <!-- AI Shortcuts -->
        <section v-if="!isSearching" class="mb-12 animate-fadeUp stagger-3">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2">
              <span class="w-7 h-7 rounded-lg flex items-center justify-center bg-violet-100 dark:bg-violet-900/40 text-violet-600 dark:text-violet-300"><Bot class="w-4 h-4" /></span>
              <div>
                <h2 class="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{{ t('dash.ai') }}</h2>
                <p class="text-xs text-slate-400 dark:text-slate-500">{{ t('dash.chooseAi') }}</p>
              </div>
            </div>
            <router-link :to="{ name: 'ai-assistant' }" class="text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 transition-colors">{{ t('dash.allAi') }} →</router-link>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 stagger-children">
            <router-link
              v-for="sc in aiShortcuts"
              :key="sc.value"
              v-tilt
              v-ripple
              :to="{ name: 'ai-assistant', query: { p: sc.value } }"
              class="card card-hover-lift card-interactive p-4 flex flex-col items-center gap-2.5 group"
            >
              <AnimatedSticker :name="sc.value" size="sm" />
              <span class="font-bold text-slate-800 dark:text-slate-100 text-xs text-center truncate w-full group-hover:text-brand-600 dark:group-hover:text-brand-300 transition-colors">{{ t(`ai.purpose.${sc.value}`) || sc.label }}</span>
            </router-link>
          </div>
        </section>

        <!-- Favorites -->
        <section v-if="!isSearching && favoriteServices.length" class="mb-12 animate-fadeUp">
          <div class="flex items-center gap-2 mb-4">
            <span class="w-7 h-7 rounded-lg flex items-center justify-center bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400"><Star class="w-4 h-4" /></span>
            <h2 class="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{{ t('dash.favorites') }}</h2>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 stagger-children">
            <ServiceCard v-for="svc in favoriteServices" :key="svc.id" v-bind="svc" />
          </div>
        </section>

        <!-- Search empty -->
        <div v-if="isSearching && !hasResults" class="text-center py-24 animate-fadeUp">
          <div class="flex justify-center mb-4">
            <AnimatedSticker name="search" size="xl" />
          </div>
          <p class="font-bold text-slate-700 dark:text-slate-300 text-lg">{{ t('dash.none') }}</p>
          <p class="text-sm text-slate-400 mt-1.5">{{ t('dash.tryOther') }}</p>
        </div>

        <!-- All Services -->
        <div v-if="servicesStore.loading" class="text-center py-12 text-slate-400">
          <div class="inline-block w-8 h-8 border-[3px] border-brand-500/30 border-t-brand-500 rounded-full animate-spin360 mb-3"></div>
          <p class="text-sm font-medium">{{ t('dash.servicesLoading') }}</p>
        </div>
        <div v-else class="space-y-12">
          <section v-for="cat in filteredCategories" :key="cat.id" class="animate-fadeUp">
            <div class="flex items-center gap-2.5 mb-4">
              <span class="w-7 h-7 rounded-lg flex items-center justify-center bg-brand-100 dark:bg-brand-900/40 text-brand-600 dark:text-brand-300"><Layers class="w-4 h-4" /></span>
              <h2 class="text-xs font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{{ t(`cat.${cat.slug}`) || t(cat.name) || cat.name }}</h2>
            </div>
            <p v-if="cat.description" class="text-sm text-slate-500 dark:text-slate-400 mb-4 -mt-2 pl-9">{{ t(`cat.${cat.slug}.desc`) || t(cat.description) || cat.description }}</p>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 stagger-children">
              <ServiceCard v-for="svc in cat.services" :key="svc.id" v-bind="svc" />
            </div>
          </section>
        </div>

      </main>
    </div>
  </div>
</template>
