<script setup>
defineProps({
  src: { type: String, required: true },
  alt: { type: String, default: '' },
  size: { type: String, default: 'md' }, // sm | md | lg | xl
})
</script>

<template>
  <span class="sticker-wrap inline-block" :class="[
    size === 'sm' ? 'w-8 h-8' :
    size === 'lg' ? 'w-16 h-16' :
    size === 'xl' ? 'w-24 h-24' : 'w-12 h-12'
  ]">
    <img
      :src="src"
      :alt="alt"
      class="sticker w-full h-full object-cover rounded-full select-none"
      draggable="false"
    />
  </span>
</template>

<style scoped>
.sticker-wrap {
  display: inline-block;
  filter: drop-shadow(0 4px 10px rgba(59 130 246 / 0.20));
  animation: stickerFloat 4s ease-in-out infinite;
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), filter 0.3s ease;
}
.sticker-wrap:hover {
  filter: drop-shadow(0 8px 20px rgba(59 130 246 / 0.35));
  transform: scale(1.18) rotate(8deg) !important;
  animation-play-state: paused;
}
.sticker {
  border-radius: 50%;
  box-shadow: 0 0 0 2.5px rgba(255 255 255 / 0.70);
}
html.dark .sticker {
  box-shadow: 0 0 0 2px rgba(255 255 255 / 0.15);
}

@keyframes stickerFloat {
  0%, 100% { transform: translateY(0) rotate(-2deg) scale(1); }
  33%       { transform: translateY(-8px) rotate(3deg) scale(1.04); }
  66%       { transform: translateY(-3px) rotate(-1deg) scale(1.01); }
}
</style>
