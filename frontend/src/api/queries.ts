import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { eq, useLiveQuery } from '@tanstack/react-db'
import { api, type TaskFilters, type TaskStatus } from './client'
import { activityKeys, taskKeys, userKeys } from './query-keys'
import { fetchAllTasks, taskCollection } from './task-collection'

async function invalidateTaskData(queryClient: ReturnType<typeof useQueryClient>) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: taskKeys.all }),
    queryClient.invalidateQueries({ queryKey: activityKeys.all }),
  ])
}

export function useTasks(filters: TaskFilters = {}) {
  return useQuery({
    queryKey: taskKeys.list(filters),
    queryFn: () => api.getTasks(filters),
  })
}

export function useAllTasks() {
  const liveQuery = useLiveQuery(taskCollection)
  const queryClient = useQueryClient()
  const queryState = queryClient.getQueryState(taskKeys.allTasks())

  return {
    data: liveQuery.data,
    error: queryState?.error,
    isPending: liveQuery.isLoading,
    isError: liveQuery.isLoadingError || liveQuery.isSyncError,
    refetch: () => taskCollection.utils.refetch({ throwOnError: true }),
  }
}

export function useTasksByStatus(status: TaskStatus) {
  return useLiveQuery({
    query: (query) =>
      query
        .from({ task: taskCollection })
        .where(({ task }) => eq(task.status, status))
        .select(({ task }) => task),
  })
}

export function useFilteredTasks(
  filters: TaskFilters = {},
  enabled = true,
) {
  return useQuery({
    queryKey: taskKeys.filtered(filters),
    queryFn: () => fetchAllTasks(filters),
    enabled,
  })
}

export function useTask(id: string) {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: () => api.getTask(id),
  })
}

export function useUsers() {
  return useQuery({
    queryKey: userKeys.all,
    queryFn: api.getUsers,
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.createUser,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  })
}

export function useTaskActivities(id: string) {
  return useQuery({
    queryKey: taskKeys.activities(id),
    queryFn: () => api.getTaskActivities(id),
  })
}

export function useRecentTaskActivities(limit = 8) {
  return useQuery({
    queryKey: activityKeys.recent(limit),
    queryFn: () => api.getRecentTaskActivities(limit),
  })
}

export function useCreateTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.createTask,
    onSuccess: () => invalidateTaskData(queryClient),
  })
}

export function useUpdateTask(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Parameters<typeof api.updateTask>[1]) =>
      api.updateTask(id, input),
    onSuccess: (task) => {
      queryClient.setQueryData(taskKeys.detail(id), task)
      return invalidateTaskData(queryClient)
    },
  })
}

export function useUpdateTaskStatus(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (status: Parameters<typeof api.updateTaskStatus>[1]) =>
      api.updateTaskStatus(id, status),
    onSuccess: (task) => {
      queryClient.setQueryData(taskKeys.detail(id), task)
      return invalidateTaskData(queryClient)
    },
  })
}

export function useAssignTask(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (assigneeId: string | null) => api.assignTask(id, assigneeId),
    onSuccess: (task) => {
      queryClient.setQueryData(taskKeys.detail(id), task)
      return invalidateTaskData(queryClient)
    },
  })
}

export function useDeleteTask() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: api.deleteTask,
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: taskKeys.detail(id) })
      return invalidateTaskData(queryClient)
    },
  })
}
