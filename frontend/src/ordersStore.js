import { defineStore } from 'pinia'

export const statuses = ['Pending', 'In Progress', 'Completed']

export const useOrdersStore = defineStore('ordersStore', {
  state: () => ({
    authenticated: null, orders: [], loading: false, saving: '', error: '', feedback: '', connected: null
  }),
  actions: {
    async signIn(username, password) {
      if (this.saving || this.loading) return
      this.saving = 'login'
      this.error = ''
      try {
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        })
        if (!response.ok) {
          const result = await response.json()
          this.error = result.details || 'Sign-in failed.'
          return
        }
      } catch {
        this.error = 'Unable to reach the orders API. Please retry.'
        return
      } finally {
        this.saving = ''
      }
      this.authenticated = true
      await this.fetchOrders()
    },
    async changePassword(currentPassword, newPassword) {
      if (this.saving || this.loading) return 'Please wait for the current request.'
      this.saving = 'password'
      try {
        const response = await fetch('/api/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword, newPassword })
        })
        if (!response.ok && response.status !== 401) {
          const result = await response.json()
          return result.details || 'Unable to change password.'
        }
        this.$reset()
        this.authenticated = false
        if (response.ok) this.feedback = 'Password changed. Sign in with your new password.'
        else this.error = 'Session expired. Please sign in again.'
        return ''
      } catch {
        return 'Unable to confirm the password change. Check your connection.'
      } finally {
        this.saving = ''
      }
    },
    async signOut() {
      if (this.loading || this.saving) return
      this.saving = 'logout'
      try {
        const response = await fetch('/api/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}'
        })
        if (!response.ok && response.status !== 401) throw new Error()
        this.$reset()
        this.authenticated = false
      } catch {
        this.error = 'Sign-out failed. Check your connection and retry.'
      } finally {
        this.saving = ''
      }
    },
    async request(method, data, id = '') {
      if (this.loading || this.saving) return false
      this.loading = method === 'GET'
      this.saving = this.loading ? '' : id || 'new'
      this.error = this.feedback = ''
      try {
        const response = await fetch('/api/orders' + (id ? '/' + id : ''), {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        })
        if (response.status === 401) {
          const expired = this.authenticated
          this.$reset()
          this.authenticated = false
          if (expired) this.error = 'Session expired. Please sign in again.'
          return false
        }
        const result = await response.json()
        this.connected = true
        this.authenticated = true
        if (!response.ok) throw new Error(result.details || 'Request failed.')
        if (this.loading) this.orders = result
        else {
          if (id) this.orders = this.orders.map(row => row.orderId === id ? result : row)
          else this.orders.unshift(result)
          this.feedback = result.orderId + (id ? ' updated to ' + result.status : ' created.')
        }
        return true
      } catch (error) {
        const offline = error instanceof TypeError || error instanceof SyntaxError
        this.connected = !offline
        this.error = offline ? 'Unable to reach the orders API. Please retry.' : error.message
        return false
      } finally {
        this.loading = false
        this.saving = ''
      }
    },
    fetchOrders() { return this.request('GET') },
    createOrder(order) { return this.request('POST', order) },
    advance(order) {
      const status = statuses[statuses.indexOf(order.status) + 1]
      if (status) return this.request('PATCH', { status }, order.orderId)
    }
  }
})
