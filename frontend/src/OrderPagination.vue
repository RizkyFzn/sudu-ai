<script setup>
import { computed, nextTick, ref } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = defineProps({
  page: { type: Number, required: true },
  size: { type: Number, required: true },
  total: { type: Number, required: true }
})
const emit = defineEmits(['change'])
const last = computed(() => Math.ceil(props.total / props.size) || 1)
const offset = computed(() => (props.page - 1) * props.size)
const previous = ref()
const next = ref()

// Keep the first and last page within reach, even in long lists.
const links = computed(() => {
  if (last.value <= 7) return Array.from({ length: last.value }, (_, i) => i + 1)
  const center = Math.max(4, Math.min(props.page, last.value - 3))
  return [1, center === 4 ? 2 : null, center - 1, center, center + 1,
    center === last.value - 3 ? last.value - 1 : null, last.value]
})

async function step(target) {
  emit('change', target)
  await nextTick()
  if (next.value.disabled) previous.value.focus()
  else if (previous.value.disabled) next.value.focus()
}
</script>

<template>
  <footer>
    <span aria-live="polite">{{ total ? offset+1 + '–' + Math.min(total, offset+size) + ' of ' : '' }}{{ total }} orders</span>
    <nav aria-label="Order pages" :class="{ many: last > 7 }">
      <button ref="previous" aria-label="Previous" :disabled="page === 1" @click="step(page-1)">
        <ChevronLeft/><span>Previous</span>
      </button>
      <div class="numbers" v-if="last > 1">
        <template v-for="(number, index) in links" :key="number ?? 'gap'+index">
          <span v-if="!number" aria-hidden="true">…</span>
          <button v-else :aria-label="'Page ' + number" :aria-current="page === number ? 'page' : undefined"
            @click="emit('change', number)">{{ number }}</button>
        </template>
      </div>
      <button ref="next" aria-label="Next" :disabled="page === last" @click="step(page+1)">
        <span>Next</span><ChevronRight/>
      </button>
      <label v-if="last > 1" class="jump">
        Page
        <select aria-label="Go to page" :value="page" @change="emit('change', Number($event.target.value))">
          <option v-for="number in last" :key="number" :value="number">{{ number }}</option>
        </select>
        of {{ last }}
      </label>
    </nav>
  </footer>
</template>

<style scoped>
footer, nav, .numbers, .jump { display: flex; align-items: center; }
footer { padding: 14px 20px; gap: 12px; color: var(--muted); font-size: 13px; justify-content: space-between; }
nav, .numbers { gap: 5px; }
button, select { height: 34px; padding: 0 10px; gap: 4px; }
.numbers button { min-width: 34px; border-color: transparent; padding: 0 6px; }
.numbers button[aria-current] { background: var(--blue); color: white; font-weight: 600; }
.numbers span { padding: 0 3px; }
.jump { display: none; gap: 7px; white-space: nowrap; }
.many .jump { display: flex; border-left: 1px solid var(--line); padding-left: 14px; margin-left: 8px; }
select { color: #1b293e; font-variant-numeric: tabular-nums; }
@media (max-width: 960px) {
  footer { border-top: 1px solid var(--line); padding: 12px; flex-wrap: wrap; }
  .numbers { display: none; }
  nav { gap: 8px; }
  .jump, .many .jump { display: flex; order: 1; border: 0; padding: 0; margin: 0; }
  nav > button:last-of-type { order: 2; }
  button, select { height: 44px; min-width: 44px; font-size: 16px; }
}
@media (max-width: 600px) {
  footer { justify-content: center; }
  nav { width: 100%; justify-content: space-between; }
  button span { display: none; }
  .jump { font-size: 14px; }
}
</style>
