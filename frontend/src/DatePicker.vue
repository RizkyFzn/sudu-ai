<script setup>
import { ref } from 'vue'
import { CalendarDays } from 'lucide-vue-next'
import { parseDate } from '@internationalized/date'
import Calendar from './ui/Calendar.vue'

defineProps({ minimum: String, invalid: Boolean })
const date = defineModel({ type: String })
const picker = ref()
const calendarSession = ref(0)

function openCalendar() {
  picker.value.showModal()
  // Remount after showModal so the grid can focus the selected date on every open.
  calendarSession.value++
}
const format = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

function choose(day) {
  date.value = day.toString()
  picker.value.close()
}
</script>

<template>
  <label for="due-date">Due date (UTC)</label>
  <button id="due-date" type="button" aria-haspopup="dialog" aria-describedby="date-error"
    :aria-invalid="invalid" @click="openCalendar">
    <CalendarDays/>{{ date ? format.format(new Date(date)) : 'Select date' }}
  </button>
  <dialog ref="picker" aria-label="Choose due date (UTC)">
    <Calendar v-if="calendarSession" :key="calendarSession" :minimum="parseDate(minimum)"
      :selected="date ? parseDate(date) : undefined" @select="choose"/>
    <div class="shortcuts">
      <button type="button" @click="picker.close()">Cancel</button>
      <button type="button" @click="choose(minimum)">Today (UTC)</button>
    </div>
  </dialog>
</template>

<style scoped>
#due-date { width: 100%; height: 42px; justify-content: flex-start; }
dialog { width: min(352px, 94%); padding: 14px; }
.shortcuts { display: flex; justify-content: space-between; padding-top: 8px; }
</style>
