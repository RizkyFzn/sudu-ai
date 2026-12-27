<script setup>
import { nextTick, reactive, ref } from 'vue'
import DatePicker from './DatePicker.vue'
import { X } from 'lucide-vue-next'
import { statuses, useOrdersStore } from './ordersStore'

const emit = defineEmits(['created'])
const store = useOrdersStore()
const modal = ref()
const form = reactive({})
const editing = ref(null)
const errors = ref({})
const today = ref('')

function open(row = null) {
  editing.value = row
  Object.assign(form, { productName: row?.productName ?? '', quantity: row?.quantity ?? '',
    dueDate: row?.dueDate ?? '', status: row?.status ?? statuses[0] })
  today.value = new Date().toISOString().slice(0, 10)
  errors.value = {}
  store.error = ''
  modal.value.showModal()
}

async function submit() {
  errors.value = {}
  if (!form.productName.trim()) errors.value.name = 'Enter a product name.'
  if (!Number.isSafeInteger(form.quantity) || form.quantity < 1) errors.value.quantity = 'Enter a positive whole number.'
  if (!form.dueDate || (form.dueDate !== editing.value?.dueDate && form.dueDate < today.value)) errors.value.date = 'Choose today or later (UTC).'
  if (Object.keys(errors.value).length) {
    await nextTick()
    modal.value.querySelector('[aria-invalid="true"]')?.focus()
    return
  }
  if (editing.value) {
    const changes = Object.fromEntries(Object.entries(form).filter(([key, value]) => value !== editing.value[key]))
    if (!Object.keys(changes).length || await store.editOrder(editing.value, changes)) modal.value.close()
    return
  }
  const { productName, quantity, dueDate } = form
  const order = await store.createOrder({ productName, quantity, dueDate })
  if (order) {
    modal.value.close()
    emit('created')
  }
}
defineExpose({ open })
</script>

<template>
  <dialog ref="modal" aria-labelledby="title" @cancel="store.saving && $event.preventDefault()">
    <form novalidate @submit.prevent="submit">
      <div class="heading"><h2 id="title">{{ editing ? 'Edit ' + editing.orderId : 'New production order' }}</h2>
        <button type="button" aria-label="Close" :disabled="!!store.saving" @click="modal.close()"><X/></button>
      </div>
      <label>Product name<input v-model="form.productName" required maxlength="120" @input="delete errors.name" :aria-invalid="!!errors.name" aria-describedby="name-error" autofocus placeholder="e.g. Rotor Hub"></label>
      <small id="name-error" role="alert">{{ errors.name }}</small>
      <label>Quantity<input v-model="form.quantity" type="number" required min="1" @input="delete errors.quantity" :aria-invalid="!!errors.quantity" aria-describedby="quantity-error" placeholder="Units"></label>
      <small id="quantity-error" role="alert">{{ errors.quantity }}</small>
      <label v-if="editing">Status<select v-model="form.status"><option v-for="s in statuses" :key="s">{{ s }}</option></select></label>
      <DatePicker v-model="form.dueDate" :minimum="today" :invalid="!!errors.date" @update:model-value="delete errors.date"/>
      <small id="date-error" role="alert">{{ errors.date }}</small>
      <div class="error" role="alert">{{ store.error }}</div>
      <button class="primary" :disabled="!!store.saving">{{ store.saving ? 'Saving…' : editing ? 'Save changes' : 'Create order' }}</button>
    </form>
  </dialog>
</template>
