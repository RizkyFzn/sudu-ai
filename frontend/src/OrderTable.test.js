import { test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { useOrdersStore } from './ordersStore'
import OrderTable from './OrderTable.vue'

test('renders the store rows with status-specific controls', () => {
  const pinia = createPinia()
  const store = useOrdersStore(pinia)
  store.orders = ['Pending', 'In Progress', 'Completed'].map((status, i) => ({
    orderId: 'PO-0000' + (i + 1), productName: 'Rotor ' + i, quantity: 600,
    dueDate: '2027-02-01', priorityScore: 76, priorityLabel: 'High', status
  }))
  const table = mount(OrderTable, { props: { rows: store.orders }, global: { plugins: [pinia] } })
  const rows = table.findAll('tbody tr')
  expect(rows).toHaveLength(3)
  expect(rows[0].text()).toContain('Rotor 0')
  expect(rows[0].get('button').text()).toBe('Start')
  expect(rows[1].get('button').text()).toBe('Complete')
  expect(rows[2].find('.action').exists()).toBe(false)
  expect(rows[2].get('.manage').attributes('aria-label')).toContain(rows[2].get('.id').text())
})
