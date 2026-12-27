<script setup>
import { computed, nextTick, ref } from 'vue'
import { MoreHorizontal, CalendarDays, GripVertical, Sparkles } from 'lucide-vue-next'
import { statuses, useOrdersStore } from './ordersStore'

const emit = defineEmits(['manage'])
const props = defineProps({ rows: { type: Array, required: true } })
const store = useOrdersStore()
const dragging = ref(null)
const target = ref('')
const board = ref()
const busy = computed(() => store.loading || !!store.saving)
const columns = computed(() => statuses.map(status => ({
  status, cards: props.rows.filter(row => row.status === status)
})))
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
})

function start(event, row) {
  if (busy.value || event.target.closest('select, button')) {
    event.preventDefault()
    return
  }
  dragging.value = row
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', row.orderId)
}

function over(event, status) {
  if (!dragging.value || dragging.value.status === status || busy.value) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'move'
  target.value = status
}

function clear() {
  dragging.value = null
  target.value = ''
}

function drop(status) {
  const row = dragging.value
  clear()
  if (row) store.moveOrder(row, status)
}

async function choose(event, row) {
  const control = event.currentTarget
  const focused = document.activeElement === control
  const status = control.value
  // Leave the card in its confirmed column until the server accepts the change.
  control.value = row.status
  const saved = await store.moveOrder(row, status)
  if (!saved || !focused || document.activeElement !== document.body) return
  await nextTick()
  board.value?.querySelector('[data-order="' + row.orderId + '"] select')?.focus()
}
</script>

<template>
  <div class="board" ref="board" @dragend="clear" @keydown.esc="clear">
    <section v-for="(column, index) in columns" :key="column.status"
      :aria-label="column.status" class="lane" :class="{ target: target === column.status }"
      @dragover="over($event, column.status)" @drop.prevent="drop(column.status)"
      @dragleave="!$event.currentTarget.contains($event.relatedTarget) && (target = '')">
      <h2><span :class="'tone' + (index+1)"></span>{{ column.status }}<small>{{ column.cards.length }}</small></h2>
      <div v-for="row in column.cards" :key="row.orderId" :data-order="row.orderId"
        class="card" :class="{ dragging: dragging?.orderId === row.orderId }"
        :draggable="!busy" @dragstart="start($event, row)" @dragend="clear">
        <div class="meta"><GripVertical/><span class="order-number">{{ row.orderId }}</span>
          <span class="badge" :class="row.priorityLabel"><Sparkles/>{{ row.priorityScore }} · {{ row.priorityLabel }}</span>
          <button class="manage" :aria-label="'Actions for ' + row.orderId" title="Order actions"
            :disabled="busy" @click="emit('manage', row)"><MoreHorizontal/></button>
        </div>
        <h3>{{ row.productName }}</h3>
        <div class="meta details">
          <span>{{ row.quantity.toLocaleString('en-US') }} units</span>
          <span><CalendarDays/>{{ date.format(new Date(row.dueDate)) }}</span>
        </div>
        <select :aria-label="'Move ' + row.orderId + ' to status'" :value="row.status"
          :aria-disabled="busy" @change="choose($event, row)">
          <option v-for="status in statuses" :key="status">{{ status }}</option>
        </select>
        <span v-if="store.saving === row.orderId" role="status">Saving…</span>
      </div>
      <p v-if="!column.cards.length">{{ store.loading ? 'Loading…' : 'No orders' }}</p>
    </section>
  </div>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  background: #f6f8fc;
  border-top: 1px solid var(--line);
  padding: 16px;
}
.lane { min-height: 180px; border: 2px dashed transparent; border-radius: 10px; padding: 8px; }
.target { background: #e6efff; border-color: var(--blue); }
h2, .meta, .details span { display: flex; align-items: center; gap: 7px; }
h2 { font-size: 15px; margin: 0 0 14px; }
h2 span { width: 10px; height: 10px; border-radius: 50%; background: currentColor; }
small { color: var(--muted); font-size: 13px; }
.card { border: 1px solid var(--line); border-radius: 10px; padding: 15px; background: white; box-shadow: 0 2px 5px #203d6408; }
.card + .card { margin-top: 12px; }
.card[draggable="true"] { cursor: grab; }
.card[draggable="true"]:hover { border-color: #9ab7e9; }
.dragging { opacity: .45; }
.meta { color: var(--muted); font-size: 13px; flex-wrap: wrap; }
.order-number { font: 600 13px Consolas, monospace; }
.badge { margin-left: auto; }
.badge.High { background: #fff0ed; }
svg { width: 15px; }
h3 { margin: 14px 0 9px; font-size: 16px; overflow-wrap: anywhere; }
.details { justify-content: space-between; }
select { width: 100%; margin-top: 14px; }
p { padding: 30px 0; text-align: center; border: 1px dashed #c7d2e3; border-radius: 8px; }
@media (max-width: 850px) {
  .board { grid-template-columns: minmax(0, 1fr); padding: 8px; }
  .lane { min-height: 0; padding: 5px; }
  select { height: 44px; font-size: 16px; }
}
@media (prefers-reduced-motion: no-preference) {
  .lane, .card { transition: border-color .15s, background-color .15s, opacity .15s; }
}
</style>
