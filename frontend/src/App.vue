<script setup>
import { onMounted, ref } from 'vue'
import { useOrdersStore } from './ordersStore'
import Dashboard from './Dashboard.vue'

const store = useOrdersStore()
const username = ref('')
const password = ref('')

async function submit() {
  await store.signIn(username.value, password.value)
  password.value = ''
  if (store.authenticated) username.value = ''
}

onMounted(() => store.fetchOrders())
</script>

<template>
  <Dashboard v-if="store.authenticated"/>
  <main v-else class="access">
    <section class="panel" aria-labelledby="access-title">
      <strong class="brand"><img src="./logo.png" alt="" width="54" height="36">SuDu AI</strong>
      <h1 id="access-title">Production orders</h1>
      <template v-if="store.authenticated === null">
        <p v-if="store.loading" role="status">Checking session…</p>
        <template v-else>
          <p role="alert" class="error">{{ store.error }}</p>
          <button class="primary" @click="store.fetchOrders()">Retry</button>
        </template>
      </template>
      <form v-else @submit.prevent="submit">
        <p role="status">{{ store.feedback || 'Sign in to manage production orders.' }}</p>
        <label>Username<input v-model.trim="username" autocomplete="username" required></label>
        <label>Password<input v-model="password" type="password" autocomplete="current-password" required></label>
        <p role="alert" class="error">{{ store.error }}</p>
        <button class="primary" :disabled="!!store.saving">{{ store.saving ? 'Signing in…' : 'Sign in' }}</button>
      </form>
    </section>
  </main>
</template>

<style scoped>
.access { min-height: 100dvh; display: grid; place-items: center; padding: 16px; }
.panel { width: min(410px, 100%); min-width: 0; padding: clamp(20px, 5vw, 36px); }
.brand { margin-bottom: 32px; }
h1 { font-size: 25px; }
input { width: 100%; min-width: 0; }
.error:not(:empty) { margin: 16px 0 0; }
</style>
