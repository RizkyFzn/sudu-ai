<script setup>
// Adapted from shadcn-vue's New York Calendar (MIT), with scoped CSS.
import {
  CalendarRoot, CalendarHeader, CalendarHeading, CalendarPrev, CalendarNext,
  CalendarGrid, CalendarGridHead, CalendarGridRow, CalendarHeadCell,
  CalendarGridBody, CalendarCell, CalendarCellTrigger
} from 'reka-ui'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

defineProps({ minimum: Object, selected: Object })
defineEmits(['select'])
</script>

<template>
  <CalendarRoot v-slot="{ grid, weekDays }" class="calendar" locale="en-US"
    :model-value="selected" :default-placeholder="selected || minimum"
    :min-value="minimum" prevent-deselect initial-focus @update:model-value="$emit('select', $event)">
    <CalendarHeader class="month">
      <CalendarPrev type="button" aria-label="Previous month"><ChevronLeft/></CalendarPrev>
      <CalendarHeading/>
      <CalendarNext type="button" aria-label="Next month"><ChevronRight/></CalendarNext>
    </CalendarHeader>
    <CalendarGrid v-for="month in grid" :key="month.value.toString()">
      <CalendarGridHead>
        <CalendarGridRow>
          <CalendarHeadCell v-for="day in weekDays" :key="day">{{ day }}</CalendarHeadCell>
        </CalendarGridRow>
      </CalendarGridHead>
      <CalendarGridBody>
        <CalendarGridRow v-for="(week, index) in month.rows" :key="index">
          <CalendarCell v-for="day in week" :key="day.toString()" :date="day">
            <CalendarCellTrigger :day="day" :month="month.value" :data-date="day.toString()"/>
          </CalendarCell>
        </CalendarGridRow>
      </CalendarGridBody>
    </CalendarGrid>
  </CalendarRoot>
</template>

<style scoped>
.month { display: flex; align-items: center; justify-content: space-between; font-weight: 600; }
.month button { padding: 0; width: 36px; height: 36px; }
table { width: 100%; table-layout: fixed; margin: 8px 0; }
th, td { border: none; height: auto; padding: 0; text-align: center; background: transparent; }
th { padding: 8px 0; color: var(--muted); text-transform: none; }
[data-date] {
  display: grid;
  place-items: center;
  height: 38px;
  cursor: pointer;
  border-radius: 7px;
}
[data-date]:hover, [data-today] { background: #e9f2ff; color: #1647ac; }
[data-date][data-selected] { background: var(--blue); color: white; }
[data-date][data-disabled] { color: #94a3b8; cursor: default; background: white; }
[data-outside-view] { visibility: hidden; }
</style>
