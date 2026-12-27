<script setup>
import { ref } from 'vue'
import { Info } from 'lucide-vue-next'
import { TooltipProvider, TooltipRoot, TooltipTrigger, TooltipPortal, TooltipContent, TooltipArrow } from 'reka-ui'

const open = ref(false)
</script>

<template>
  <TooltipProvider :delay-duration="120">
    <TooltipRoot v-model:open="open" disable-closing-trigger>
      <TooltipTrigger class="priority-info" aria-label="About AI priority" @click="open = true">
        <Info aria-hidden="true"/>
      </TooltipTrigger>
      <TooltipPortal>
        <TooltipContent class="priority-tip" side="top" :side-offset="6" :collision-padding="12">
          Priority estimates use order quantity and time until due. Higher scores indicate greater urgency.
          <TooltipArrow class="tip-arrow"/>
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

<style>
.priority-info {
  display: inline-flex;
  vertical-align: middle;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  color: var(--muted);
  background: transparent;
  border-radius: 50%;
}
.priority-info:hover, .priority-info[data-state]:not([data-state="closed"]) { color: var(--blue); background: #e8efff; }
.priority-info svg { width: 15px; height: 15px; }
.priority-tip {
  z-index: 40;
  width: min(268px, calc(100vw - 32px));
  white-space: normal;
  text-transform: none;
  background: #162338;
  color: white;
  font-size: 14px;
  line-height: 1.5;
  letter-spacing: normal;
  padding: 12px 14px;
  box-shadow: 0 4px 14px #10213f26;
  border-radius: 8px;
}
.tip-arrow { fill: #162338; }
@media (max-width: 850px) {
  .priority-info { width: 38px; height: 38px; }
  .priority-info svg { width: 17px; height: 17px; }
}
</style>
