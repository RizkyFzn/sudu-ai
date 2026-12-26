<script setup>
import { nextTick, reactive, ref } from 'vue'
import DatePicker from './DatePicker.vue'
import { X } from 'lucide-vue-next'
import { useOrdersStore } from './ordersStore'

const emit = defineEmits(['created'])
const store = useOrdersStore()
const modal = ref()
const form = reactive({})
const errors = ref({})
const today = ref('')

function open() {
  Object.assign(form, { productName: '', quantity: '', dueDate: '' })
  today.value = new Date().toISOString().slice(0, 10)
  errors.value = {}
  store.error = store.feedback = ''
  modal.value.showModal()
}

async function submit() {
  errors.value = {}
  if (!form.productName.trim()) errors.value.name = 'Enter a product name.'
  if (!Number.isSafeInteger(form.quantity) || form.quantity < 1) errors.value.quantity = 'Enter a positive whole number.'
  if (!form.dueDate || form.dueDate < today.value) errors.value.date = 'Choose today or later (UTC).'
  if (Object.keys(errors.value).length) {
    await nextTick()
    modal.value.querySelector('[aria-invalid="true"]')?.focus()
    return
  }
  if (await store.createOrder({ ...form })) {
    modal.value.close()
    emit('created')
  }
}
defineExpose({ open })
</script>

<template>
  <dialog ref="modal" aria-labelledby="title" @cancel="store.saving && $event.preventDefault()">
    <form novalidate @submit.prevent="submit">
      <div class="heading"><h2 id="title">New production order</h2>
        <button type="button" aria-label="Close" :disabled="!!store.saving" @click="modal.close()"><X/></button>
      </div>
      <label>Product name<input v-model="form.productName" required maxlength="120" @input="delete errors.name" :aria-invalid="!!errors.name" aria-describedby="name-error" autofocus placeholder="e.g. Rotor Hub"></label>
      <small id="name-error" role="alert">{{ errors.name }}</small>
      <label>Quantity<input v-model="form.quantity" type="number" required min="1" @input="delete errors.quantity" :aria-invalid="!!errors.quantity" aria-describedby="quantity-error" placeholder="Units"></label>
      <small id="quantity-error" role="alert">{{ errors.quantity }}</small>
      <DatePicker v-model="form.dueDate" :minimum="today" :invalid="!!errors.date" @update:model-value="delete errors.date"/>
      <small id="date-error" role="alert">{{ errors.date }}</small>
      <div class="error" role="alert">{{ store.error }}</div>
      <button class="primary" :disabled="!!store.saving">{{ store.saving ? 'Creating…' : 'Create order' }}</button>
    </form>
  </dialog>
</template>
