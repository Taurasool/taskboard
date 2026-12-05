import { createCollection } from '@tanstack/react-db'
import { queryCollectionOptions } from '@tanstack/query-db-collection'
import type { Task, TaskFilters } from './client'
import { api } from './client'
import { queryClient } from './query-client'
import { taskKeys } from './query-keys'

export async function fetchAllTasks(
  filters: TaskFilters = {},
  signal?: AbortSignal,
): Promise<Task[]> {
  const tasks: Task[] = []
  let offset = 0

  while (true) {
    const page = await api.getTasks({ ...filters, limit: 100, offset }, signal)
    tasks.push(...page)
    if (page.length < 100) {
      return tasks
    }
    offset += page.length
  }
}

export const taskCollection = createCollection(
  queryCollectionOptions({
    id: 'all-tasks',
    queryKey: taskKeys.allTasks(),
    queryFn: ({ signal }) => fetchAllTasks({}, signal),
    queryClient,
    getKey: (task) => task.id,
  }),
)
