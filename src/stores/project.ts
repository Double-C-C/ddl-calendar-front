import { reactive } from 'vue'
import type { Project } from '@/api/projects'

const today = new Date()

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function addDays(date: Date, days: number) {
  const nextDate = new Date(date)
  nextDate.setDate(nextDate.getDate() + days)
  return nextDate
}

const projectState = reactive({
  projects: [
    {
      id: '1',
      title: '原神同人合本 流光集',
      platform: 'lofter',
      type: '合本',
      deadline: formatDate(addDays(today, 3)),
      isVerbal: false,
      amount: 30,
      officialUrl: 'https://lofter.com',
      status: 'active',
      createdAt: formatDate(today),
    },
    {
      id: '2',
      title: '明日方舟 约稿企划',
      platform: '微博',
      type: '约稿',
      deadline: formatDate(addDays(today, 6)),
      isVerbal: true,
      status: 'active',
      createdAt: formatDate(today),
    },
    {
      id: '3',
      title: '崩铁同人志 星穹旅途',
      platform: 'pixiv',
      type: '同人志',
      deadline: formatDate(addDays(today, 15)),
      isVerbal: false,
      amount: 50,
      officialUrl: 'https://pixiv.net',
      status: 'active',
      createdAt: formatDate(today),
    },
    {
      id: '4',
      title: '蔚蓝档案 合本企划',
      platform: 'twitter',
      type: '合本',
      deadline: formatDate(addDays(today, 30)),
      isVerbal: false,
      status: 'favorite',
      createdAt: formatDate(today),
    },
  ] as Project[],
})

function getActiveProjects() {
  return projectState.projects.filter((project) => project.status !== 'archived')
}

function getUpcoming(days: number) {
  const limit = formatDate(addDays(new Date(), days))
  return getActiveProjects()
    .filter((project) => project.deadline <= limit)
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
}

function getByDate(date: string) {
  return getActiveProjects().filter((project) => project.deadline === date)
}

function getById(id: string) {
  return projectState.projects.find((project) => project.id === id) ?? null
}

function getDeadlineCountMap() {
  const countMap: Record<string, number> = {}

  for (const project of getActiveProjects()) {
    countMap[project.deadline] = (countMap[project.deadline] ?? 0) + 1
  }

  return countMap
}

const projectStore = {
  get projects() {
    return projectState.projects
  },
  get activeProjects() {
    return getActiveProjects()
  },
  get deadlineCountMap() {
    return getDeadlineCountMap()
  },
  getUpcoming,
  getByDate,
  getById,
}

export function useProjectStore() {
  return projectStore
}
