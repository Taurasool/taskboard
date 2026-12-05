export type TaskStatus = 'OPEN' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  assigneeId: string | null
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

export interface User {
  id: string
  name: string
  email: string
  createdAt: string
  updatedAt: string
}

export interface TaskActivity {
  id: string
  taskId: string
  actorUserId: string | null
  type:
    | 'CREATED'
    | 'UPDATED'
    | 'STATUS_CHANGED'
    | 'PRIORITY_CHANGED'
    | 'ASSIGNEE_CHANGED'
    | 'DUE_DATE_CHANGED'
  details: Record<string, unknown>
  createdAt: string
}

export interface RecentTaskActivity extends TaskActivity {
  taskTitle: string
  actorName: string | null
}

export interface TaskFilters {
  q?: string
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string
  dueAfter?: string
  dueBefore?: string
  limit?: number
  offset?: number
}

export type CreateTaskInput = {
  title: string
  description?: string | null
  status?: TaskStatus
  priority?: TaskPriority
  assigneeId?: string | null
  dueDate?: string | null
}

export type UpdateTaskInput = Partial<CreateTaskInput>

export type CreateUserInput = {
  name: string
  email: string
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(message: string, status: number, code: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
const apiBaseUrl = configuredApiBaseUrl
  ? configuredApiBaseUrl.replace(/\/+$/, '')
  : '/api'

function isErrorEnvelope(
  value: unknown,
): value is { error: { code?: unknown; message?: unknown } } {
  if (typeof value !== 'object' || value === null || !('error' in value)) {
    return false
  }

  const error = value.error
  return typeof error === 'object' && error !== null
}

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })

  if (response.status === 204) {
    return undefined as T
  }

  if (!response.headers.get('content-type')?.includes('application/json')) {
    const message = response.ok
      ? 'The API returned an unexpected response.'
      : `The API could not complete the request (HTTP ${response.status}). Check that the backend is running.`
    throw new ApiError(message, response.status, 'INVALID_RESPONSE')
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiError('The API returned invalid JSON.', response.status, 'INVALID_RESPONSE')
    }
    throw error
  }

  if (!response.ok) {
    const envelope = isErrorEnvelope(payload) ? payload.error : undefined
    const message =
      typeof envelope?.message === 'string'
        ? envelope.message
        : `Request failed with status ${response.status}`
    const code = typeof envelope?.code === 'string' ? envelope.code : 'REQUEST_FAILED'
    throw new ApiError(message, response.status, code)
  }

  return payload as T
}

function queryString(filters: TaskFilters): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value))
    }
  }
  const serialized = params.toString()
  return serialized ? `?${serialized}` : ''
}

export const api = {
  getTasks(filters: TaskFilters = {}, signal?: AbortSignal): Promise<Task[]> {
    return request(`/tasks${queryString(filters)}`, signal ? { signal } : undefined)
  },

  getTask(id: string): Promise<Task> {
    return request(`/tasks/${encodeURIComponent(id)}`)
  },

  createTask(input: CreateTaskInput): Promise<Task> {
    return request('/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
    return request(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
    return request(`/tasks/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  },

  assignTask(id: string, assigneeId: string | null): Promise<Task> {
    return request(`/tasks/${encodeURIComponent(id)}/assignee`, {
      method: 'PATCH',
      body: JSON.stringify({ assigneeId }),
    })
  },

  deleteTask(id: string): Promise<void> {
    return request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' })
  },

  getUsers(): Promise<User[]> {
    return request('/users')
  },

  createUser(input: CreateUserInput): Promise<User> {
    return request('/users', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  getTaskActivities(id: string): Promise<TaskActivity[]> {
    return request(`/tasks/${encodeURIComponent(id)}/activities`)
  },

  getRecentTaskActivities(limit = 8): Promise<RecentTaskActivity[]> {
    return request(`/activities?${new URLSearchParams({ limit: String(limit) })}`)
  },
}
