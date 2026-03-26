export interface Project {
  id: string
  title: string
  platform: string
  type: string
  deadline: string
  isVerbal: boolean
  amount?: number
  officialUrl?: string
  status: 'active' | 'archived' | 'favorite'
  createdAt: string
}

const BASE = '/api'

export async function fetchProjects(params?: {
  platform?: string
  type?: string
  dateFrom?: string
  dateTo?: string
}): Promise<Project[]> {
  const q = new URLSearchParams()
  if (params?.platform) q.set('platform', params.platform)
  if (params?.type) q.set('type', params.type)
  if (params?.dateFrom) q.set('date_from', params.dateFrom)
  if (params?.dateTo) q.set('date_to', params.dateTo)
  const res = await fetch(`${BASE}/projects?${q}`)
  if (!res.ok) throw new Error('Failed to fetch projects')
  return res.json()
}

export async function createProject(data: Omit<Project, 'id' | 'createdAt'>): Promise<Project> {
  const res = await fetch(`${BASE}/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to create project')
  return res.json()
}

export async function updateProject(id: string, data: Partial<Project>): Promise<Project> {
  const res = await fetch(`${BASE}/projects/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error('Failed to update project')
  return res.json()
}

export async function deleteProject(id: string): Promise<void> {
  const res = await fetch(`${BASE}/projects/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to delete project')
}
