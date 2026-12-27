<script setup>
import { ref } from 'vue'
import { KeyRound, X } from 'lucide-vue-next'
import { useOrdersStore } from './ordersStore'

const store = useOrdersStore()
const dialog = ref()
const current = ref('')
const replacement = ref('')
const confirmation = ref('')
const error = ref('')

function clear() {
  current.value = replacement.value = confirmation.value = error.value = ''
}

async function submit() {
  if (replacement.value.trim().length < 16) {
    error.value = 'Use at least 16 characters excluding leading and trailing spaces.'
    return
  }
  if (current.value === replacement.value) {
    error.value = 'Choose a different password.'
    return
  }
  if (confirmation.value !== replacement.value) {
    error.value = 'New passwords do not match.'
    return
  }
  error.value = await store.changePassword(current.value, replacement.value)
}
</script>

<template>
  <button class="password-action" aria-label="Change password" title="Change password"
    :disabled="store.loading || !!store.saving" @click="dialog.showModal()">
    <KeyRound/><span>Change password</span>
  </button>
  <dialog ref="dialog" aria-labelledby="password-title" @close="clear"
    @cancel="store.saving && $event.preventDefault()">
    <form @submit.prevent="submit" @input="error = ''">
      <div class="heading">
        <h2 id="password-title">Change password</h2>
        <button type="button" aria-label="Close" :disabled="!!store.saving" @click="dialog.close()"><X/></button>
      </div>
      <p>Changing the operator password signs out all sessions.</p>
      <input type="hidden" autocomplete="username" value="operator">
      <label>Current password<input v-model="current" type="password" autocomplete="current-password" required autofocus></label>
      <label>New password<input v-model="replacement" type="password" autocomplete="new-password" required maxlength="128" aria-describedby="password-help"></label>
      <p id="password-help">Use 16–128 characters.</p>
      <label>Confirm new password<input v-model="confirmation" type="password" autocomplete="new-password" required maxlength="128"></label>
      <p class="error" role="alert">{{ error }}</p>
      <button class="primary" :disabled="!!store.saving">{{ store.saving ? 'Saving…' : 'Save password' }}</button>
    </form>
  </dialog>
</template>

<style scoped>
form input { min-width: 0; width: 100%; }
@media (max-width: 700px) {
  .password-action span { display: none; }
  .password-action { width: 42px; height: 42px; padding: 0; }
}
</style>
