<script setup>
import { computed, ref, watch } from 'vue'
import { Archive, Table2, Columns3, Layers, Clock3, Loader, CircleCheck, Plus, Search, ArrowDownWideNarrow, RefreshCw } from 'lucide-vue-next'
import { useOrdersStore, statuses } from './ordersStore'
import OrderTable from './OrderTable.vue'
import OrderPagination from './OrderPagination.vue'
import OrderActions from './OrderActions.vue'
import OrderBoard from './OrderBoard.vue'
import OrderToast from './OrderToast.vue'
import CreateOrder from './CreateOrder.vue'
import ChangePassword from './ChangePassword.vue'

const store = useOrdersStore()
const dialog = ref()
const actions = ref()
const view = ref('Table')
const kanban = computed(() => view.value === 'Kanban')
const archived = computed(() => view.value === 'Archived')
const active = computed(() => store.orders.filter(row => !row.archived))

function switchView(name) {
  view.value = name
  status.value = ''
  page.value = 1
}

function onRemoved() {
  searchBox.value?.focus()
}
const searchBox = ref()
const search = ref('')
const filter = ref()
const status = ref('')
const sort = ref('Newest first')
const page = ref(1)
const size = 8
const icons = [Layers, Clock3, Loader, CircleCheck]
const summary = computed(() => ['Active orders', ...statuses].map((label, index) => ({
  label, count: index ? active.value.filter(row => row.status === label).length : active.value.length
})))
const rows = computed(() => {
  const query = search.value.trim().toLowerCase()
  const result = store.orders.filter(row =>
    !!row.archived === archived.value &&
    (!status.value || row.status === status.value) &&
    (row.productName + ' ' + row.orderId).toLowerCase().includes(query))
  if (sort.value === 'Priority score') result.sort((a, b) => b.priorityScore - a.priorityScore)
  if (sort.value === 'Due date') result.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  return result
})
const pageCount = computed(() => Math.ceil(rows.value.length / size) || 1)
watch(pageCount, count => { page.value = Math.min(page.value, count) })
const offset = computed(() => (page.value - 1) * size)
function onCreated() {
  if (archived.value) switchView('Table')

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
    <div role="alert" class="error">{{ store.error }}</div>
    <section class="panel" aria-label="Orders">
      <div class="toolbar" @input="page = 1">
        <div class="views" role="group" aria-label="Order view">
          <button :aria-pressed="view === 'Table'" @click="switchView('Table')"><Table2/>Table</button>
          <button :aria-pressed="kanban" @click="switchView('Kanban')"><Columns3/>Kanban</button>
          <button :aria-pressed="archived" @click="switchView('Archived')"><Archive/>Archived</button>
        </div>
        <label class="search"><Search/><input ref="searchBox" aria-label="Search orders" v-model="search" type="search" placeholder="Search by order ID or product"></label>
        <select v-if="!kanban" ref="filter" aria-label="Filter by status" v-model="status">
          <option value="">All statuses</option><option v-for="s in statuses" :key="s">{{ s }}</option>
        </select>
        <label class="sort"><ArrowDownWideNarrow/><select aria-label="Sort orders" v-model="sort">
          <option>Newest first</option><option>Due date</option><option>Priority score</option>
        </select></label>
        <button aria-label="Refresh orders" title="Refresh orders" :aria-disabled="store.loading || !!store.saving" @click="store.fetchOrders()"><RefreshCw/></button>
      </div>
      <OrderBoard v-if="kanban" @manage="actions.open($event)" :rows="rows"/>
      <OrderTable v-else @manage="actions.open($event)" @removed="filter.focus()" :rows="rows.slice(offset, offset + size)"/>
      <OrderPagination v-if="!kanban" :page="page" :size="size" :total="rows.length" @change="page = $event"/>
    </section>
    <CreateOrder ref="dialog" @created="onCreated"/>
    <OrderActions ref="actions" @edit="dialog.open($event)" @removed="onRemoved"/>
    <OrderToast v-if="store.notification" :key="store.notification.title" :notification="store.notification"
      @dismiss="store.notification = null"/>
  </main>
</template>
