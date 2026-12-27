<script setup>
import { onMounted, onUnmounted } from 'vue'
import { CircleCheck, X } from 'lucide-vue-next'

defineProps({ notification: { type: Object, required: true } })
const emit = defineEmits(['dismiss'])
let timer
function pause() {
  clearTimeout(timer)
}
function resume() {
  pause()
  timer = setTimeout(() => emit('dismiss'), 5000)
}
onMounted(resume)
onUnmounted(pause)
</script>

<template>
  <div class="toast" @mouseenter="pause" @mouseleave="resume" @focusin="pause" @focusout="resume">
    <CircleCheck/>
    <div role="status"><strong>{{ notification.title }}</strong><span>{{ notification.product }}</span></div>
    <button aria-label="Dismiss notification" @click="emit('dismiss')"><X/></button>
  </div>
</template>

<style scoped>
.toast {
  display: flex;
  align-items: center;
  gap: 12px;
  position: fixed;
  z-index: 10;
  right: 18px;
  bottom: max(18px, env(safe-area-inset-bottom));
  width: min(360px, calc(100% - 36px));
  border-radius: 12px;
  box-shadow: 0 8px 28px #14203930;
  padding: 16px;
  background: #12243e;
  color: white;
}
.toast > svg { color: #65e6ba; width: 24px; height: 24px; }
span { display: block; margin-top: 4px; color: #d3ddec; overflow-wrap: anywhere; }
button { background: transparent; border: none; color: white; padding: 0; width: 34px; flex-shrink: 0; margin-left: auto; }
button:hover:enabled { background: #ffffff20; }
@media (prefers-reduced-motion: no-preference) {
  .toast { animation: reveal .18s ease-out; }
}
</style>
