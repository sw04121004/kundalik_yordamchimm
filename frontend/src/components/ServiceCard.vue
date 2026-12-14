<script setup>
import { computed } from 'vue'
import { Star, Wrench } from 'lucide-vue-next'
import { useServicesStore } from '../store/services'
import { useI18n } from '../i18n'

const props = defineProps({
  icon:         { type: String,          default: '⚙️' },
  name:         { type: String,          required: true },
  description:  { type: String,          default: '' },
  to:           { type: [String, Object], default: '#' },
  route:        { type: String,          default: '' },
  slug:         { type: String,          default: '' },
  showFavorite: { type: Boolean,         default: true },
})

const { t } = useI18n()
const servicesStore = useServicesStore()
const isFavorite = computed(() => props.slug ? servicesStore.isFavorite(props.slug) : false)
const target = computed(() => props.route || props.to || '#')

const displayName = computed(() => {
  if (props.slug) {
    const bySvc = t(`svc.${props.slug}.name`)
    if (bySvc && bySvc !== `svc.${props.slug}.name`) return bySvc
  }
  return t(props.name) || props.name
})

const displayDescription = computed(() => {
  if (props.slug) {
    const bySvc = t(`svc.${props.slug}.desc`)
    if (bySvc && bySvc !== `svc.${props.slug}.desc`) return bySvc
  }
  return t(props.description) || props.description
})

function toggleFavorite(event) {
  event.preventDefault()
  event.stopPropagation()
  if (props.slug) servicesStore.toggleFavorite(props.slug)
}
</script>

<template>
  <component
    :is="target === '#' ? 'div' : 'router-link'"
    :to="target !== '#' ? target : undefined"
    class="service-card card card-hover-lift card-interactive group relative flex flex-col gap-3.5 p-4 sm:p-5 cursor-pointer overflow-hidden rounded-2xl"
  >
    <!-- Shimmer sweep on hover -->
    <span
      class="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
      aria-hidden="true"
    >
      <span class="absolute inset-y-0 -left-full w-1/2 bg-gradient-to-r from-transparent via-white/8 to-transparent skew-x-[-18deg] group-hover:animate-shimmerSweep"></span>
    </span>

    <!-- Favorite button -->
    <button
      v-if="showFavorite && slug"
      class="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 z-10"
      :class="isFavorite
        ? 'text-amber-500 bg-amber-50 dark:bg-amber-400/10 scale-110'
        : 'text-slate-300 dark:text-slate-600 hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-400/10'"
      :title="isFavorite ? t('common.favRemove') : t('common.favAdd')"
      @click="toggleFavorite"
    >
      <Star
        class="w-3.5 h-3.5 transition-transform duration-200"
        :class="isFavorite ? 'scale-110' : 'group-hover:scale-110'"
        :fill="isFavorite ? 'currentColor' : 'none'"
        aria-hidden="true"
      />
    </button>

    <!-- Icon -->
    <div
      class="service-card-icon w-11 h-11 rounded-2xl flex items-center justify-center text-xl shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
      style="box-shadow: 0 2px 8px rgba(0 0 0 / 0.08);"
    >
      <slot name="icon">
        <span v-if="icon" aria-hidden="true">{{ icon }}</span>
        <Wrench v-else class="w-5 h-5" aria-hidden="true" />
      </slot>
    </div>

    <!-- Text -->
    <div class="pr-5 flex-1 min-w-0">
      <h3
        class="font-bold text-sm leading-snug text-slate-800 dark:text-slate-100 group-hover:text-brand-600 dark:group-hover:text-brand-300 transition-colors duration-200 truncate"
      >
        {{ displayName }}
      </h3>
      <p
        v-if="displayDescription"
        class="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed line-clamp-2"
      >
        {{ displayDescription }}
      </p>
    </div>

    <!-- Arrow indicator -->
    <span
      class="absolute bottom-3 right-3.5 text-brand-300/0 group-hover:text-brand-500/60 dark:group-hover:text-brand-400/60 transition-all duration-200 text-xs font-bold translate-x-1 group-hover:translate-x-0"
      aria-hidden="true"
    >→</span>
  </component>
</template>
