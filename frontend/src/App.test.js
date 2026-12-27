import { expect, test, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia } from 'pinia'
import App from './App.vue'

test('validates, creates, and advances an order through the dashboard', async () => {
  const order = {
    orderId: 'PO-00001', productName: 'Hub', quantity: 10,
    dueDate: '2099-01-01', priorityScore: 1, priorityLabel: 'Low', status: 'Pending'
  }
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json(order, { status: 201 }))
    .mockResolvedValueOnce(Response.json({ ...order, status: 'In Progress' }))
    .mockResolvedValueOnce(Response.json({ ...order, status: 'Completed' }))
  vi.stubGlobal('fetch', fetch)
  const wrapper = mount(App, { attachTo: document.body, global: { plugins: [createPinia()] } })
  try {
    await flushPromises()
    const createOrder = wrapper.getComponent({ name: 'CreateOrder' })
    const dialog = createOrder.get('dialog').element
    dialog.showModal = vi.fn()
    dialog.close = vi.fn()
    await wrapper.get('main > .heading button').trigger('click')
    await createOrder.get('form').trigger('submit')
    expect(wrapper.text()).toContain('Enter a product name.')
    await createOrder.get('form input').setValue('Hub')
    await createOrder.get('input[type=number]').setValue('10')
    createOrder.getComponent({ name: 'DatePicker' }).vm.$emit('update:modelValue', '2099-01-01')
    await createOrder.get('form').trigger('submit')
    await flushPromises()
    expect(dialog.close).toHaveBeenCalled()
    const start = wrapper.get('tbody button')
    start.element.focus()
    await start.trigger('click')
    await flushPromises()
    expect(fetch).toHaveBeenLastCalledWith('/api/orders/PO-00001',
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ status: 'In Progress' }) }))
    expect(wrapper.get('tbody button').text()).toBe('Complete')
    expect(document.activeElement).toBe(start.element)
    await wrapper.get('tbody button').trigger('click')
    await flushPromises()
    expect(document.activeElement).toBe(wrapper.get('.done').element)
  } finally {
    wrapper.unmount()
    vi.unstubAllGlobals()
  }
})
