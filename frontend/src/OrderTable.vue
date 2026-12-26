<script setup>
import { Sparkles, Check, ArrowRight } from 'lucide-vue-next'
import { useOrdersStore, statuses } from './ordersStore'

const props = defineProps({ rows: { type: Array, required: true } })
const emit = defineEmits(['removed'])
async function advance(row, button) {
  if (store.loading || store.saving) return
  const cell = button.parentElement
  const hadFocus = document.activeElement === button
  const updated = await store.advance(row)
  if (!updated || !hadFocus) return
  if (document.activeElement !== document.body && document.activeElement !== button) return
  if (!props.rows.some(item => item.orderId === row.orderId)) emit('removed')
  else cell.querySelector('.done')?.focus()
}
const store = useOrdersStore()
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'
})
</script>

<template>
  <div class="scroll" role="region" aria-label="Production order table">
    <table>
      <thead><tr>
        <th>Order ID</th><th>Product name</th><th>Quantity</th><th>Status</th><th>Due date</th>
        <th><Sparkles class="spark"/>AI priority</th><th>Action</th>
      </tr></thead>
      <tbody>
        <tr v-for="row in rows" :key="row.orderId">
          <td class="id">{{ row.orderId }}</td>
          <td class="product">{{ row.productName }}</td>
          <td data-label="Quantity">{{ row.quantity.toLocaleString('en-US') }}</td>
          <td><span class="badge" :class="'tone'+(statuses.indexOf(row.status)+1)"><b></b>{{ row.status }}</span></td>
          <td data-label="Due date">{{ dateFormat.format(new Date(row.dueDate)) }}</td>
          <td data-label="AI priority"><div class="score" :class="row.priorityLabel">
            <strong>{{ row.priorityScore }}</strong><span><i :style="{ width: row.priorityScore + '%' }"></i></span>{{ row.priorityLabel }}
          </div></td>
          <td>
            <span class="done" tabindex="-1" v-if="row.status === 'Completed'"><Check/>Done</span>
            <button v-else class="action" :aria-disabled="store.loading || !!store.saving"
              :aria-label="(row.status === 'Pending' ? 'Start ' : 'Complete ') + row.orderId"
              @click="advance(row, $event.currentTarget)">
              {{ store.saving === row.orderId ? 'Saving…' : row.status === 'Pending' ? 'Start' : 'Complete' }}<ArrowRight/>
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <p class="empty" v-if="!rows.length">{{ store.loading ? 'Loading orders…' : store.error ? 'Orders unavailable' : 'No matching orders' }}</p>
</template>
