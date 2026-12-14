<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../store/auth'
import ThemeSwitcher from './ThemeSwitcher.vue'
import { LogOut, UserRound } from 'lucide-vue-next'
import { useI18n } from '../i18n'
import LanguageSwitcher from './LanguageSwitcher.vue'

const router = useRouter()
const auth = useAuthStore()
const { t } = useI18n()
const menuOpen = ref(false)
const accountMenuRef = ref(null)
const accountButtonRef = ref(null)

async function handleLogout() {
  menuOpen.value = false
  await auth.logout()
  router.push({ name: 'login' })
}

function handleOutsideClick(event) {
  if (accountMenuRef.value && !accountMenuRef.value.contains(event.target)) {
    menuOpen.value = false
  }
}

function handleMenuKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) {
    menuOpen.value = false
    accountButtonRef.value?.focus()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleOutsideClick)
  document.addEventListener('keydown', handleMenuKeydown)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', handleOutsideClick)
  document.removeEventListener('keydown', handleMenuKeydown)
})
</script>

<template>
  <header class="app-header sticky top-0 z-40 transition-colors duration-300">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

      <!-- Logo -->
      <router-link :to="{ name: 'dashboard' }" class="flex items-center gap-2.5 shrink-0 group">
        <div class="logo-badge w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-base shadow-lg group-hover:scale-110 group-hover:rotate-6 transition-all duration-300 animate-float select-none">
          Q
        </div>
        <span class="font-extrabold text-base text-slate-800 dark:text-slate-100 hidden sm:inline tracking-tight">
          {{ t('app.name') }}
        </span>
      </router-link>

      <!-- Nav -->
      <nav class="hidden md:flex items-center gap-1">
        <router-link
          v-for="item in [
            { name: 'dashboard', label: t('nav.services') },
            { name: 'ai-assistant', label: '🤖 ' + t('nav.ai') },
            { name: 'planner',      label: '📅 ' + t('nav.planner') },
          ]"
          :key="item.name"
          :to="{ name: item.name }"
          class="relative px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 whitespace-nowrap"
          :class="$route.name === item.name
            ? 'text-brand-700 dark:text-brand-300'
            : 'text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-300 hover:bg-slate-100/60 dark:hover:bg-white/5'"
        >
          <!-- Active indicator pill -->
          <span
            v-if="$route.name === item.name"
            class="absolute inset-0 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-white/5 dark:to-white/3 -z-10 ring-1 ring-inset ring-brand-200/60 dark:ring-brand-500/20"
          ></span>
          {{ item.label }}
        </router-link>
      </nav>

      <!-- Right side controls -->
      <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <LanguageSwitcher />

        <span v-if="auth.user" class="hidden lg:block text-sm text-slate-500 dark:text-slate-400">
          <span class="font-bold text-slate-700 dark:text-slate-200">{{ auth.user.first_name || auth.user.username }}</span>
        </span>

        <ThemeSwitcher />

        <!-- Account menu -->
        <div v-if="auth.isAuthenticated" ref="accountMenuRef" class="relative">
          <button
            ref="accountButtonRef"
            type="button"
            class="relative w-9 h-9 rounded-full font-bold text-sm flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 overflow-hidden select-none"
            style="background: linear-gradient(135deg, rgb(var(--brand-400)), rgb(var(--brand-600))); color: #fff; box-shadow: 0 2px 8px rgba(37 99 235 / 0.30);"
            :aria-label="t('nav.openMenu')"
            aria-haspopup="menu"
            :aria-expanded="menuOpen"
            aria-controls="account-menu"
            @click="menuOpen = !menuOpen"
          >
            {{ (auth.user?.username || 'U').charAt(0).toUpperCase() }}
            <!-- Pulse ring on hover -->
            <span class="absolute inset-0 rounded-full ring-2 ring-brand-400/0 group-hover:ring-brand-400/40 transition-all duration-300"></span>
          </button>

          <transition name="pop">
            <div
              v-if="menuOpen"
              id="account-menu"
              class="absolute right-0 mt-2.5 w-52 glass-surface p-1.5 text-sm z-50 origin-top-right"
              role="menu"
              @click="menuOpen = false"
            >
              <!-- Mobile nav items -->
              <router-link
                v-for="mobileItem in [
                  { name: 'ai-assistant', label: '🤖 ' + t('nav.ai') },
                  { name: 'planner', label: '📅 ' + t('nav.planner') },
                ]"
                :key="mobileItem.name"
                :to="{ name: mobileItem.name }"
                class="md:hidden w-full text-left px-3 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 font-semibold transition-colors duration-150 flex items-center gap-2 hover:bg-brand-50 dark:hover:bg-white/6"
              >
                {{ mobileItem.label }}
              </router-link>

              <div class="md:hidden h-px bg-slate-100 dark:bg-white/8 mx-2 my-1"></div>

              <router-link
                :to="{ name: 'profile' }"
                role="menuitem"
                class="w-full text-left px-3 py-2.5 rounded-xl text-slate-600 dark:text-slate-300 font-semibold transition-colors duration-150 flex items-center gap-2.5 hover:bg-brand-50 dark:hover:bg-white/6"
              >
                <UserRound class="w-4 h-4 shrink-0" aria-hidden="true" />
                {{ t('nav.profile') }}
              </router-link>

              <div class="h-px bg-slate-100 dark:bg-white/8 mx-2 my-1"></div>

              <button
                type="button"
                role="menuitem"
                class="w-full text-left px-3 py-2.5 rounded-xl font-semibold transition-colors duration-150 flex items-center gap-2.5 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10"
                @click="handleLogout"
              >
                <LogOut class="w-4 h-4 shrink-0" aria-hidden="true" />
                {{ t('nav.logout') }}
              </button>
            </div>
          </transition>
        </div>

        <!-- Guest login button -->
        <router-link
          v-else
          :to="{ name: 'login' }"
          class="btn-primary text-xs sm:text-sm py-2 px-4 rounded-xl"
        >
          {{ t('login.submit') }}
        </router-link>
      </div>
    </div>
  </header>
</template>
