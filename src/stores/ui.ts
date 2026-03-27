import { reactive } from 'vue'
import type { ViewMode } from '@/views/calendar/type'

const uiState = reactive({
  viewMode: 'month' as ViewMode,
  selectedDate: '',
})

function setViewMode(mode: ViewMode) {
  uiState.viewMode = mode
}

function setSelectedDate(date: string) {
  uiState.selectedDate = date
}

const uiStore = {
  get viewMode() {
    return uiState.viewMode
  },
  get selectedDate() {
    return uiState.selectedDate
  },
  setViewMode,
  setSelectedDate,
}

export function useUiStore() {
  return uiStore
}
