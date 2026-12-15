<script setup>
import { computed } from 'vue'
import {
  ArrowLeftRight, Banknote, BarChart3, BellRing, Bot, Brain, Briefcase,
  Calculator, CalendarClock, CalendarDays, CalendarRange, CaseSensitive,
  CheckCheck, ChefHat, Clock, CloudSun, Code2, Coins, Compass, Dices,
  Eraser, FileSearch, FileText, GraduationCap, HeartPulse, Home, Image,
  Landmark, Languages, LayoutGrid, Lightbulb, Maximize2, Minimize2,
  Palette, Percent, QrCode, RotateCw, Ruler, Scale, Scissors, Search,
  ShieldCheck, Sparkles, Target, Thermometer, Timer, TrendingUp,
  UserPlus, Wallet, Wrench, Zap,
} from 'lucide-vue-next'

const props = defineProps({
  name: { type: String, default: '' },
  icon: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm | md | lg | xl
  animated: { type: Boolean, default: true },
})

const STICKER_PRESETS = {
  // Hisob-kitob
  'foiz-hisoblagich': {
    component: Percent,
    gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
    shadow: 'rgba(16 185 129 / 0.35)',
    motion: 'bob',
  },
  'oddiy-kalkulyator': {
    component: Calculator,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
    shadow: 'rgba(59 130 246 / 0.35)',
    motion: 'bob',
  },
  'ortacha-qiymat': {
    component: BarChart3,
    gradient: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
    shadow: 'rgba(139 92 246 / 0.35)',
    motion: 'bob',
  },
  'bmi-hisoblagich': {
    component: HeartPulse,
    gradient: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)',
    shadow: 'rgba(244 63 94 / 0.35)',
    motion: 'heartbeat',
  },

  // Konvertorlar
  'uzunlik-konvertori': {
    component: Ruler,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
    shadow: 'rgba(14 165 233 / 0.35)',
    motion: 'bob',
  },
  'ogirlik-konvertori': {
    component: Scale,
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
    shadow: 'rgba(245 158 11 / 0.35)',
    motion: 'tilt',
  },
  'harorat-konvertori': {
    component: Thermometer,
    gradient: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
    shadow: 'rgba(249 115 22 / 0.35)',
    motion: 'bob',
  },
  'valyuta-konvertori': {
    component: ArrowLeftRight,
    gradient: 'linear-gradient(135deg, #facc15 0%, #ca8a04 100%)',
    shadow: 'rgba(234 179 8 / 0.35)',
    motion: 'tilt',
  },

  // Sana va vaqt
  'sana-farqi': {
    component: CalendarRange,
    gradient: 'linear-gradient(135deg, #818cf8 0%, #4f46e5 100%)',
    shadow: 'rgba(99 102 241 / 0.35)',
    motion: 'bob',
  },
  'kun-hisoblagich': {
    component: CalendarClock,
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%)',
    shadow: 'rgba(20 184 166 / 0.35)',
    motion: 'bob',
  },

  // Matn
  'soz-belgi-sanagich': {
    component: FileText,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #4f46e5 100%)',
    shadow: 'rgba(79 70 229 / 0.35)',
    motion: 'bob',
  },
  'harf-ozgartirish': {
    component: CaseSensitive,
    gradient: 'linear-gradient(135deg, #c084fc 0%, #9333ea 100%)',
    shadow: 'rgba(168 85 247 / 0.35)',
    motion: 'bob',
  },
  transliterator: {
    component: Languages,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    shadow: 'rgba(37 99 235 / 0.35)',
    motion: 'tilt',
  },
  'matnni-tozalash': {
    component: Eraser,
    gradient: 'linear-gradient(135deg, #4ade80 0%, #16a34a 100%)',
    shadow: 'rgba(34 197 94 / 0.35)',
    motion: 'bob',
  },

  // Generatorlar
  'parol-generatori': {
    component: ShieldCheck,
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
    shadow: 'rgba(124 58 237 / 0.38)',
    motion: 'pulse',
  },
  'random-son-generatori': {
    component: Dices,
    gradient: 'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
    shadow: 'rgba(236 72 153 / 0.35)',
    motion: 'tilt',
  },
  'qr-kod-generatori': {
    component: QrCode,
    gradient: 'linear-gradient(135deg, #22d3ee 0%, #0284c7 100%)',
    shadow: 'rgba(6 182 212 / 0.35)',
    motion: 'bob',
  },

  // Rasm
  'rasm-olchamini-ozgartirish': {
    component: Maximize2,
    gradient: 'linear-gradient(135deg, #a855f7 0%, #6366f1 100%)',
    shadow: 'rgba(139 92 246 / 0.35)',
    motion: 'bob',
  },
  'fonni-ochirish': {
    component: Scissors,
    gradient: 'linear-gradient(135deg, #fb7185 0%, #f43f5e 100%)',
    shadow: 'rgba(244 63 94 / 0.35)',
    motion: 'tilt',
  },
  'rasmni-aylantirish': {
    component: RotateCw,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #0ea5e9 100%)',
    shadow: 'rgba(14 165 233 / 0.35)',
    motion: 'spinSoft',
  },
  'rasm-filtrlari': {
    component: Palette,
    gradient: 'linear-gradient(135deg, #f472b6 0%, #8b5cf6 100%)',
    shadow: 'rgba(217 70 239 / 0.35)',
    motion: 'bob',
  },
  'image-format': {
    component: Image,
    gradient: 'linear-gradient(135deg, #fb923c 0%, #e11d48 100%)',
    shadow: 'rgba(249 115 22 / 0.35)',
    motion: 'bob',
  },
  'image-compress': {
    component: Minimize2,
    gradient: 'linear-gradient(135deg, #34d399 0%, #0d9488 100%)',
    shadow: 'rgba(20 184 166 / 0.35)',
    motion: 'bob',
  },

  // Vaqt va unumdorlik
  pomodoro: {
    component: Timer,
    gradient: 'linear-gradient(135deg, #f87171 0%, #dc2626 100%)',
    shadow: 'rgba(239 68 68 / 0.35)',
    motion: 'pulse',
  },
  'vaqt-trekeri': {
    component: Clock,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    shadow: 'rgba(59 130 246 / 0.35)',
    motion: 'bob',
  },
  'odatlar-taqvimi': {
    component: CheckCheck,
    gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
    shadow: 'rgba(16 185 129 / 0.35)',
    motion: 'bob',
  },
  'maqsadlar-doskasi': {
    component: Target,
    gradient: 'linear-gradient(135deg, #fb923c 0%, #dc2626 100%)',
    shadow: 'rgba(234 88 12 / 0.35)',
    motion: 'pulse',
  },

  // Moliya
  'mening-pulim': {
    component: Wallet,
    gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
    shadow: 'rgba(16 185 129 / 0.38)',
    motion: 'bob',
  },
  'kredit-kalkulyatori': {
    component: Landmark,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #1d4ed8 100%)',
    shadow: 'rgba(37 99 235 / 0.35)',
    motion: 'bob',
  },
  'oylik-hisoblagich': {
    component: Banknote,
    gradient: 'linear-gradient(135deg, #4ade80 0%, #0d9488 100%)',
    shadow: 'rgba(16 185 129 / 0.35)',
    motion: 'tilt',
  },
  'omonat-depozit': {
    component: TrendingUp,
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #0284c7 100%)',
    shadow: 'rgba(14 165 233 / 0.35)',
    motion: 'bob',
  },
  'currency-rates': {
    component: Coins,
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #ea580c 100%)',
    shadow: 'rgba(245 158 11 / 0.38)',
    motion: 'tilt',
  },

  // Aqlli hisob-kitob
  'hisoblab-ber': {
    component: Brain,
    gradient: 'linear-gradient(135deg, #a78bfa 0%, #ec4899 100%)',
    shadow: 'rgba(168 85 247 / 0.38)',
    motion: 'pulse',
  },
  'maktab-kalkulyatori': {
    component: Compass,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #7c3aed 100%)',
    shadow: 'rgba(99 102 241 / 0.35)',
    motion: 'tilt',
  },

  // AI & Feature keys
  general: {
    component: Bot,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #4f46e5 100%)',
    shadow: 'rgba(79 70 229 / 0.36)',
    motion: 'bob',
  },
  kitchen: {
    component: ChefHat,
    gradient: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
    shadow: 'rgba(249 115 22 / 0.36)',
    motion: 'tilt',
  },
  'oshxona-ai': {
    component: ChefHat,
    gradient: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
    shadow: 'rgba(249 115 22 / 0.36)',
    motion: 'tilt',
  },
  study: {
    component: GraduationCap,
    gradient: 'linear-gradient(135deg, #818cf8 0%, #7c3aed 100%)',
    shadow: 'rgba(124 58 237 / 0.36)',
    motion: 'bob',
  },
  'oqish-ai': {
    component: GraduationCap,
    gradient: 'linear-gradient(135deg, #818cf8 0%, #7c3aed 100%)',
    shadow: 'rgba(124 58 237 / 0.36)',
    motion: 'bob',
  },
  document: {
    component: FileSearch,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
    shadow: 'rgba(14 165 233 / 0.36)',
    motion: 'bob',
  },
  'hujjat-ai': {
    component: FileSearch,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
    shadow: 'rgba(14 165 233 / 0.36)',
    motion: 'bob',
  },
  translation: {
    component: Languages,
    gradient: 'linear-gradient(135deg, #2dd4bf 0%, #0d9488 100%)',
    shadow: 'rgba(20 184 166 / 0.36)',
    motion: 'tilt',
  },
  home: {
    component: Home,
    gradient: 'linear-gradient(135deg, #4ade80 0%, #059669 100%)',
    shadow: 'rgba(16 185 129 / 0.36)',
    motion: 'bob',
  },
  'uy-ai': {
    component: Home,
    gradient: 'linear-gradient(135deg, #4ade80 0%, #059669 100%)',
    shadow: 'rgba(16 185 129 / 0.36)',
    motion: 'bob',
  },
  finance: {
    component: Wallet,
    gradient: 'linear-gradient(135deg, #34d399 0%, #047857 100%)',
    shadow: 'rgba(16 185 129 / 0.38)',
    motion: 'bob',
  },
  programming: {
    component: Code2,
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #4338ca 100%)',
    shadow: 'rgba(99 102 241 / 0.38)',
    motion: 'bob',
  },
  ideas: {
    component: Lightbulb,
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%)',
    shadow: 'rgba(245 158 11 / 0.38)',
    motion: 'pulse',
  },
  cv: {
    component: Briefcase,
    gradient: 'linear-gradient(135deg, #f472b6 0%, #db2777 100%)',
    shadow: 'rgba(236 72 153 / 0.36)',
    motion: 'bob',
  },
  planner: {
    component: CalendarDays,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
    shadow: 'rgba(59 130 246 / 0.38)',
    motion: 'bob',
  },
  reminders: {
    component: BellRing,
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #ea580c 100%)',
    shadow: 'rgba(245 158 11 / 0.38)',
    motion: 'tilt',
  },
  weather: {
    component: CloudSun,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    shadow: 'rgba(14 165 233 / 0.38)',
    motion: 'bob',
  },
  'ob-havo': {
    component: CloudSun,
    gradient: 'linear-gradient(135deg, #38bdf8 0%, #2563eb 100%)',
    shadow: 'rgba(14 165 233 / 0.38)',
    motion: 'bob',
  },
  search: {
    component: Search,
    gradient: 'linear-gradient(135deg, #818cf8 0%, #4f46e5 100%)',
    shadow: 'rgba(99 102 241 / 0.35)',
    motion: 'bob',
  },
  'step-1': {
    component: UserPlus,
    gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
    shadow: 'rgba(16 185 129 / 0.35)',
    motion: 'bob',
  },
  'step-2': {
    component: LayoutGrid,
    gradient: 'linear-gradient(135deg, #60a5fa 0%, #4f46e5 100%)',
    shadow: 'rgba(59 130 246 / 0.35)',
    motion: 'tilt',
  },
  'step-3': {
    component: Zap,
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #ea580c 100%)',
    shadow: 'rgba(245 158 11 / 0.38)',
    motion: 'pulse',
  },
}

const ICON_EMOJI_FALLBACK = {
  '🧮': 'oddiy-kalkulyator',
  '➗': 'oddiy-kalkulyator',
  '📊': 'ortacha-qiymat',
  '⚕️': 'bmi-hisoblagich',
  '📏': 'uzunlik-konvertori',
  '⚖️': 'ogirlik-konvertori',
  '🌡️': 'harorat-konvertori',
  '💱': 'valyuta-konvertori',
  '📅': 'sana-farqi',
  '⏱️': 'vaqt-trekeri',
  '🔤': 'soz-belgi-sanagich',
  '🔡': 'harf-ozgartirish',
  '🔄': 'transliterator',
  '🧹': 'matnni-tozalash',
  '🔐': 'parol-generatori',
  '🎲': 'random-son-generatori',
  '🔳': 'qr-kod-generatori',
  '🖼️': 'rasm-olchamini-ozgartirish',
  '✂️': 'fonni-ochirish',
  '🔃': 'rasmni-aylantirish',
  '🎨': 'rasm-filtrlari',
  '🍳': 'kitchen',
  '🏠': 'home',
  '🍅': 'pomodoro',
  '✅': 'odatlar-taqvimi',
  '🎯': 'maqsadlar-doskasi',
  '📚': 'study',
  '📄': 'document',
  '💰': 'finance',
  '🏦': 'kredit-kalkulyatori',
  '💵': 'oylik-hisoblagich',
  '📈': 'omonat-depozit',
  '🧠': 'hisoblab-ber',
  '🌤️': 'weather',
  '🌦️': 'weather',
  '🤖': 'general',
  '🌍': 'translation',
  '💻': 'programming',
  '💡': 'ideas',
  '💼': 'cv',
  '1️⃣': 'step-1',
  '2️⃣': 'step-2',
  '3️⃣': 'step-3',
}

const DEFAULT_PRESET = {
  component: Sparkles,
  gradient: 'linear-gradient(135deg, #60a5fa 0%, #6366f1 100%)',
  shadow: 'rgba(99 102 241 / 0.35)',
  motion: 'bob',
}

const preset = computed(() => {
  const byName = props.name && STICKER_PRESETS[props.name]
  if (byName) return byName
  const mappedKey = props.icon && ICON_EMOJI_FALLBACK[props.icon]
  if (mappedKey && STICKER_PRESETS[mappedKey]) return STICKER_PRESETS[mappedKey]
  return { ...DEFAULT_PRESET, component: props.icon ? Sparkles : Wrench }
})

const boxClass = computed(() => {
  if (props.size === 'sm') return 'w-9 h-9 rounded-xl'
  if (props.size === 'lg') return 'w-14 h-14 rounded-2xl'
  if (props.size === 'xl') return 'w-16 h-16 rounded-[20px]'
  return 'w-12 h-12 rounded-2xl'
})

const iconClass = computed(() => {
  if (props.size === 'sm') return 'w-4 h-4'
  if (props.size === 'lg') return 'w-7 h-7'
  if (props.size === 'xl') return 'w-8 h-8'
  return 'w-6 h-6'
})
</script>

<template>
  <span
    class="animated-sticker relative inline-flex items-center justify-center shrink-0 select-none text-white"
    :class="[boxClass, animated ? `sticker-motion-${preset.motion}` : '']"
    :style="{
      background: preset.gradient,
      boxShadow: `0 8px 20px -4px ${preset.shadow}, inset 0 1.5px 1px rgba(255,255,255,0.45)`,
    }"
    aria-hidden="true"
  >
    <!-- Glossy 3D top sheen -->
    <span
      class="pointer-events-none absolute inset-0 rounded-[inherit]"
      style="background: linear-gradient(155deg, rgba(255,255,255,0.36) 0%, rgba(255,255,255,0.06) 45%, transparent 55%)"
    ></span>

    <!-- Crisp vector icon -->
    <component
      :is="preset.component"
      class="sticker-glyph relative z-10 drop-shadow-sm"
      :class="iconClass"
      :stroke-width="2.1"
    />

    <!-- Twinkling micro-sparkle accent -->
    <span
      v-if="animated"
      class="sticker-sparkle pointer-events-none absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-white shadow-sm ring-2 ring-white/40"
    ></span>
  </span>
</template>

<style scoped>
.animated-sticker {
  transition:
    transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.3s ease,
    filter 0.3s ease;
  will-change: transform;
}

.group:hover .animated-sticker,
.animated-sticker:hover {
  transform: translateY(-3px) scale(1.1) rotate(-4deg);
  filter: brightness(1.07);
}

.sticker-glyph {
  transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.group:hover .sticker-glyph,
.animated-sticker:hover .sticker-glyph {
  transform: scale(1.08) rotate(4deg);
}

.sticker-sparkle {
  animation: stickerTwinkle 2.6s ease-in-out infinite;
}

.sticker-motion-bob {
  animation: stickerBob 4.2s ease-in-out infinite;
}

.sticker-motion-tilt {
  animation: stickerTilt 4.8s ease-in-out infinite;
}

.sticker-motion-pulse {
  animation: stickerPulse 2.8s ease-in-out infinite;
}

.sticker-motion-heartbeat {
  animation: stickerBeat 2s ease-in-out infinite;
}

.sticker-motion-spinSoft .sticker-glyph {
  animation: stickerSpinSoft 9s linear infinite;
}

@keyframes stickerBob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

@keyframes stickerTilt {
  0%, 100% { transform: rotate(-2deg) translateY(0); }
  50% { transform: rotate(3deg) translateY(-2.5px); }
}

@keyframes stickerPulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

@keyframes stickerBeat {
  0%, 100% { transform: scale(1); }
  14% { transform: scale(1.1); }
  28% { transform: scale(1); }
  42% { transform: scale(1.06); }
}

@keyframes stickerSpinSoft {
  to { transform: rotate(360deg); }
}

@keyframes stickerTwinkle {
  0%, 100% { transform: scale(0.7); opacity: 0.55; }
  50% { transform: scale(1.15); opacity: 1; }
}
</style>
