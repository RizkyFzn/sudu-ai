<script setup>
import { computed, nextTick, ref } from 'vue'
import { Layers, Clock3, Loader, CircleCheck, Plus, Search, ArrowDownWideNarrow, RefreshCw, Sparkles } from 'lucide-vue-next'
import { useOrdersStore, statuses } from './ordersStore'
import OrderTable from './OrderTable.vue'
import CreateOrder from './CreateOrder.vue'
import ChangePassword from './ChangePassword.vue'

const store = useOrdersStore()
const dialog = ref()
const search = ref('')
const filter = ref()
const previous = ref()
const next = ref()
async function changePage(target) {
  page.value = target
  await nextTick()
  if (next.value.disabled) previous.value.focus()
  else if (previous.value.disabled) next.value.focus()
}
const status = ref('')
const sort = ref('Newest first')
const page = ref(1)
const size = 8
const icons = [Layers, Clock3, Loader, CircleCheck]
const summary = computed(() => ['Total orders', ...statuses].map((label, index) => ({
  label, count: index ? store.orders.filter(row => row.status === label).length : store.orders.length
})))
const rows = computed(() => {
  const query = search.value.trim().toLowerCase()
  const result = store.orders.filter(row =>
    (!status.value || row.status === status.value) &&
    (row.productName + ' ' + row.orderId).toLowerCase().includes(query))
  if (sort.value === 'Priority score') result.sort((a, b) => b.priorityScore - a.priorityScore)
  if (sort.value === 'Due date') result.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  return result
})
const current = computed(() => Math.min(page.value, Math.ceil(rows.value.length / size) || 1))
const offset = computed(() => (current.value - 1) * size)
function reset() {
  search.value = status.value = ''
  sort.value = 'Newest first'
  page.value = 1
}

</script>

<template>
  <header><div class="wrap bar">
    <strong class="brand"><img src="./logo.png" alt="" width="54" height="36">SuDu AI</strong>
    <span class="section">Manufacturing</span>
    <span class="connection"><b :class="{ online: store.connected }"></b>{{ store.connected === null ? 'Connecting' : store.connected ? 'Connected' : 'Offline' }}</span>
    <ChangePassword/>
    <button class="logout" :disabled="store.loading || !!store.saving" @click="store.signOut()">Sign out</button>
  </div></header>
  <main class="wrap">
    <div class="heading">
      <div><h1>Production orders</h1><p>Track production progress and manage order priorities.</p></div>
      <button class="primary" @click="dialog.open()" :disabled="store.loading || !!store.saving"><Plus/>New order</button>
    </div>
    <section class="metrics" aria-label="Order totals">
      <article v-for="(item, index) in summary" :key="item.label">
        <span class="tile" :class="'tone'+index"><component :is="icons[index]"/></span>
        <div>{{ item.label }}<strong>{{ store.loading ? '…' : item.count }}</strong></div>
      </article>
    </section>
    <div role="status" class="feedback">{{ store.feedback }}</div>
    <div role="alert" class="error">{{ store.error }}</div>
    <section class="panel" aria-label="Orders">
      <div class="toolbar" @input="page = 1">
        <label class="search"><Search/><input aria-label="Search orders" v-model="search" type="search" placeholder="Search by order ID or product"></label>
        <select ref="filter" aria-label="Filter by status" v-model="status">
          <option value="">All statuses</option><option v-for="s in statuses" :key="s">{{ s }}</option>
        </select>
        <label class="sort"><ArrowDownWideNarrow/><select aria-label="Sort orders" v-model="sort">
          <option>Newest first</option><option>Due date</option><option>Priority score</option>
        </select></label>
        <button aria-label="Refresh orders" title="Refresh orders" :aria-disabled="store.loading || !!store.saving" @click="store.fetchOrders()"><RefreshCw/></button>
      </div>
      <OrderTable @removed="filter.focus()" :rows="rows.slice(offset, offset + size)"/>
      <footer>
        <span aria-live="polite">{{ rows.length ? offset+1 + '–' + Math.min(rows.length, offset+size) + ' of ' : '' }}{{ rows.length }} orders</span>
        <button ref="previous" :disabled="current === 1" @click="changePage(current - 1)">Previous</button>
        <button ref="next" :disabled="offset + size >= rows.length" @click="changePage(current + 1)">Next</button>
      </footer>
    </section>
    <p class="note"><Sparkles/>Priority estimates use order quantity and time until due. Higher scores indicate greater urgency.</p>
    <CreateOrder ref="dialog" @created="reset"/>
  </main>
</template>
