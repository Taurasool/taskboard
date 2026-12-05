import type { TaskFilters } from './client'

export const taskKeys = {
  all: ['tasks'] as const,
  lists: () => [...taskKeys.all, 'list'] as const,
  list: (filters: TaskFilters) => [...taskKeys.lists(), filters] as const,
  filtered: (filters: TaskFilters) => [...taskKeys.all, 'filtered', filters] as const,
  allTasks: () => [...taskKeys.all, 'all'] as const,
  details: () => [...taskKeys.all, 'detail'] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
  activities: (id: string) => [...taskKeys.all, 'activities', id] as const,
}

export const userKeys = {
  all: ['users'] as const,
}

export const activityKeys = {
  all: ['activities'] as const,
  recent: (limit: number) => [...activityKeys.all, 'recent', limit] as const,
}
