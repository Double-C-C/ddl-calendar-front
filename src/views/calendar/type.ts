export type ViewMode = 'month' | 'year'

export type CalendarCell = {
  col: number
  row: number
  date: string
  day: number
  inMonth: boolean
  isToday: boolean
  count: number
}

export type YearCell = {
  col: number
  row: number
  date: string
  day: number
  isToday: boolean
  count: number
}
