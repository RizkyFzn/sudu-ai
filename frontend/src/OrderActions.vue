<script setup>
import { nextTick, ref } from 'vue'
import { Archive, ArchiveRestore, Pencil, Trash2, X } from 'lucide-vue-next'
import { useOrdersStore } from './ordersStore'

const store = useOrdersStore()
const emit = defineEmits(['edit', 'removed'])
const dialog = ref()
const selected = ref(null)
const deleting = ref(false)
const cancel = ref()

async function open(row) {
  if (store.saving || store.loading) return
  store.error = ''
  selected.value = row
  deleting.value = false
  await nextTick()
  dialog.value.showModal()
}

function edit() {
  dialog.value.close()
  emit('edit', selected.value)
}

async function confirmDelete() {
  deleting.value = true
  await nextTick()
  cancel.value.focus()
}

async function apply() {
  const order = selected.value
  const saved = deleting.value
    ? await store.deleteOrder(order)
    : await store.setArchived(order, !order.archived)
  if (saved) {
    dialog.value.close()
    emit('removed')
  }
}
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" aria-labelledby="action-title" @cancel="store.saving && $event.preventDefault()">
    <template v-if="selected">
      <div class="heading">
        <h2 id="action-title">{{ deleting ? 'Delete ' + selected.orderId + '?' : selected.orderId }}</h2>
        <button type="button" aria-label="Close" :disabled="!!store.saving" @click="dialog.close()"><X/></button>
      </div>
      <strong>{{ selected.productName }}</strong>
      <p>{{ selected.quantity.toLocaleString('en-US') }} units · {{ selected.status }}</p>
      <div v-if="deleting">
        <p>This permanently deletes the order. You cannot undo this action.</p>
        <div class="confirm">
          <button ref="cancel" :disabled="!!store.saving" @click="dialog.close()">Cancel</button>
          <button class="danger" :disabled="!!store.saving" @click="apply">
            {{ store.saving ? 'Deleting…' : 'Delete permanently' }}
          </button>
        </div>
      </div>
      <div v-else class="options">
        <button v-if="!selected.archived" :disabled="!!store.saving" @click="edit"><Pencil/>Edit order</button>
        <button :disabled="!!store.saving" @click="apply">
          <template v-if="selected.archived"><ArchiveRestore/>Restore order</template>
          <template v-else><Archive/>Archive order</template>
        </button>
        <button class="remove" :disabled="!!store.saving" @click="confirmDelete"><Trash2/>Delete order</button>
      </div>
      <p role="alert" class="error">{{ store.error }}</p>
    </template>
  </dialog>
</template>

<style scoped>
.heading { margin: 0 0 20px; }
h2 { font-size: 20px; }
strong { overflow-wrap: anywhere; }
.options, .confirm { display: grid; gap: 8px; margin-top: 20px; }
.options button { justify-content: flex-start; height: 44px; }
.remove { color: #b42318; }
.confirm { grid-template-columns: auto 1fr; }
.danger { color: white; background: #b42318; border: none; }
.danger:hover:enabled { background: #981e16; }
</style>
