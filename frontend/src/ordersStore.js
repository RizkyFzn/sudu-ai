import { defineStore } from 'pinia'

export const statuses = ['Pending', 'In Progress', 'Completed']

export const useOrdersStore = defineStore('ordersStore', {
  state: () => ({
    authenticated: null, orders: [], loading: false, saving: '', error: '', feedback: '', notification: null, connected: null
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
      this.error = ''
      if (method !== 'GET') this.notification = null
      try {
        const url = '/api/orders' + (id ? '/' + id : '')
        const response = await fetch(this.loading ? url + '?archived=all' : url, {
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
        const result = response.status === 204 ? null : await response.json()
        this.connected = true
        this.authenticated = true
        if (!response.ok) throw new Error(result.details || 'Request failed.')
        if (method === 'GET') {
          this.orders = result
          return true
        }
        if (method === 'POST') {
          this.orders.unshift(result)
          this.notify(result, 'created')
          return result
        }
        const index = this.orders.findIndex(row => row.orderId === id)
        const order = this.orders[index]
        if (method === 'DELETE') {
          if (order) {
            this.orders.splice(index, 1)
            this.notify(order, 'permanently deleted')
          }
          return true
        }
        if (order) this.orders[index] = result
        if (data.archived !== undefined) this.notify(result, result.archived ? 'archived' : 'restored')
        else if (order && order.status !== result.status) this.notify(result, 'updated to ' + result.status)
        else this.notify(result, 'saved')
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
    notify(order, action) {
      this.notification = { title: order.orderId + ' ' + action + '.', product: order.productName }
    },
    fetchOrders() { return this.request('GET') },
    createOrder(order) { return this.request('POST', order) },
    editOrder(order, fields) { return this.request('PATCH', fields, order.orderId) },
    setArchived(order, archived) { return this.request('PATCH', { archived }, order.orderId) },
    deleteOrder(order) { return this.request('DELETE', {}, order.orderId) },
    moveOrder(order, status) {
      if (status !== order.status && statuses.includes(status)) {
        return this.request('PATCH', { status }, order.orderId)
      }
    },
    advance(order) {
      const status = statuses[statuses.indexOf(order.status) + 1]
      return this.moveOrder(order, status)
    }
  }
})
