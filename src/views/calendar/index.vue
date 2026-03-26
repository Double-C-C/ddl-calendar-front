<script setup lang="ts">
import { NButton } from 'naive-ui'
import { useUiStore } from '@/stores/ui'
import { useRouter } from 'vue-router'
import CalendarMonth from './components/CalendarMonth.vue'
import CalendarYear from './components/CalendarYear.vue'

const uiStore = useUiStore()
const router = useRouter()

function onDayClick(date: string) {
  router.push({ path: '/projects', query: { date } })
}
</script>

<template>
  <div class="calendar-view">
    <div class="calendar-toolbar">
      <h2 class="calendar-title">截稿日历</h2>
      <div class="view-switch">
        <NButton
          :type="uiStore.viewMode === 'month' ? 'primary' : 'default'"
          @click="uiStore.setViewMode('month')"
        >
          月视图
        </NButton>
        <NButton
          :type="uiStore.viewMode === 'year' ? 'primary' : 'default'"
          @click="uiStore.setViewMode('year')"
        >
          年视图
        </NButton>
      </div>
    </div>

    <CalendarMonth v-if="uiStore.viewMode === 'month'" @day-click="onDayClick" />
    <CalendarYear v-else @day-click="onDayClick" />
  </div>
</template>

<style scoped>
.calendar-view {
  padding: 24px;
}

.calendar-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
}

.calendar-title {
  margin: 0;
  color: #1f2937;
  font-size: 22px;
  font-weight: 600;
}

.view-switch {
  display: flex;
  gap: 8px;
}
</style>
