<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AnimatedSticker from './AnimatedSticker.vue'
import { useI18n } from '../i18n'

const { t } = useI18n()
const route = useRoute()

const props = defineProps({
  icon: { type: String, default: '⚙️' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  hint: { type: String, default: '' },
  slug: { type: String, default: '' },
})

const ROUTE_TO_STICKER = {
  '/finance': 'mening-pulim',
  '/kitchen': 'kitchen',
  '/study': 'study',
  '/document': 'document',
  '/home-services': 'home',
  '/tools/pomodoro': 'pomodoro',
  '/tools/universal-calc': 'hisoblab-ber',
  '/tools/math-calc': 'maktab-kalkulyatori',
  '/tools/currency-rates': 'currency-rates',
  '/tools/image-format': 'image-format',
  '/tools/image-compress': 'image-compress',
  '/tools/image-bg-remove': 'fonni-ochirish',
  '/tools/image-rotate': 'rasmni-aylantirish',
  '/tools/image-filters': 'rasm-filtrlari',
  '/tools/image-resizer': 'rasm-olchamini-ozgartirish',
  '/tools/loan-calculator': 'kredit-kalkulyatori',
  '/tools/salary-calc': 'oylik-hisoblagich',
  '/tools/deposit-calculator': 'omonat-depozit',
  '/tools/time-tracker': 'vaqt-trekeri',
  '/tools/habit-tracker': 'odatlar-taqvimi',
  '/tools/goal-board': 'maqsadlar-doskasi',
  '/tools/case-converter': 'harf-ozgartirish',
  '/tools/transliterator': 'transliterator',
  '/tools/text-cleaner': 'matnni-tozalash',
  '/tools/text-counter': 'soz-belgi-sanagich',
  '/tools/random-number': 'random-son-generatori',
}

const resolvedStickerName = computed(() => props.slug || ROUTE_TO_STICKER[route.path] || '')

const displayTitle = computed(() => {
  if (props.slug) {
    const byTool = t(`tool.${props.slug}.title`)
    if (byTool && byTool !== `tool.${props.slug}.title`) return byTool
    const bySvc = t(`svc.${props.slug}.name`)
    if (bySvc && bySvc !== `svc.${props.slug}.name`) return bySvc
  }
  return t(props.title) || props.title
})

const displayDescription = computed(() => {
  if (props.slug) {
    const byTool = t(`tool.${props.slug}.desc`)
    if (byTool && byTool !== `tool.${props.slug}.desc`) return byTool
    const bySvc = t(`svc.${props.slug}.desc`)
    if (bySvc && bySvc !== `svc.${props.slug}.desc`) return bySvc
  }
  return t(props.description) || props.description
})

const displayHint = computed(() => {
  if (props.slug) {
    const bySlug = t(`tool.${props.slug}.hint`)
    if (bySlug && bySlug !== `tool.${props.slug}.hint`) return bySlug
  }
  return t(props.hint) || props.hint
})
</script>

<template>
  <div class="relative min-h-screen bg-gradient-to-b from-brand-50/60 to-slate-50 dark:from-[#1b2230] dark:to-[#111318] overflow-hidden">
    <div class="glow-orb w-72 h-72 -top-10 -right-10 bg-brand-400/15 dark:bg-brand-500/12" aria-hidden="true"></div>
    <div class="glow-orb w-64 h-64 bottom-10 -left-16 bg-indigo-400/10 dark:bg-indigo-500/10" style="animation-delay: 1.5s" aria-hidden="true"></div>
    <slot name="header" />
    <main class="relative max-w-2xl mx-auto px-4 sm:px-6 py-10 animate-fadeUp">
      <router-link
        :to="{ name: 'dashboard' }"
        class="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400 hover:text-brand-600 transition mb-6"
      >
        ← {{ t('common.back') }}
      </router-link>

      <div class="flex items-center gap-3.5 mb-2">
        <AnimatedSticker :name="resolvedStickerName" :icon="icon" size="md" />
        <div>
          <h1 class="text-xl font-extrabold text-slate-800 dark:text-slate-100">{{ displayTitle }}</h1>
          <p v-if="displayDescription" class="text-sm text-slate-500 dark:text-slate-400">{{ displayDescription }}</p>
        </div>
      </div>

      <div
        v-if="displayHint"
        class="mt-5 flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/40 text-amber-800 dark:text-amber-300 text-sm px-4 py-3 animate-fadeUp"
      >
        <span class="text-base leading-none mt-0.5">💡</span>
        <span>{{ displayHint }}</span>
      </div>

      <div class="glass-surface p-6 sm:p-7 mt-6 animate-fadeUp">
        <slot />
      </div>
    </main>
  </div>
</template>
