import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  CheckCheck,
  CircleDashed,
  Clock3,
  ListTodo,
  Plus,
  Search,
  TrendingUp,
  X,
} from 'lucide-react'
import type {
  Task,
  TaskActivity,
  TaskFilters,
  TaskPriority,
  TaskStatus,
} from '../api/client'
import { getErrorMessage } from '../api/errors'
import {
  useAllTasks,
  useFilteredTasks,
  useRecentTaskActivities,
  useUsers,
} from '../api/queries'
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
} from '../components/common'
import { TaskTable } from '../components/task-ui'
import { useCurrentTime } from '../hooks/use-current-time'

const cards = [
  { key: 'all', label: 'Total tasks', icon: ListTodo, color: 'violet' },
  { key: 'open', label: 'Open tasks', icon: CircleDashed, color: 'blue' },
  { key: 'progress', label: 'In progress', icon: Clock3, color: 'amber' },
  { key: 'completed', label: 'Completed', icon: CheckCheck, color: 'green' },
  { key: 'overdue', label: 'Overdue', icon: TrendingUp, color: 'rose' },
] as const

const statusOptions: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'COMPLETED', label: 'Completed' },
]

const priorityOptions: { value: TaskPriority | ''; label: string }[] = [
  { value: '', label: 'All priorities' },
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]

const activityLabels: Record<TaskActivity['type'], string> = {
  CREATED: 'created this task',
  UPDATED: 'updated task details',
  STATUS_CHANGED: 'changed the status',
  PRIORITY_CHANGED: 'changed the priority',
  ASSIGNEE_CHANGED: 'changed the assignee',
  DUE_DATE_CHANGED: 'changed the due date',
}

function isOverdue(
  task: Task,
  now: number,
): task is Task & { dueDate: string } {
  return (
    now > 0 &&
    task.status !== 'COMPLETED' &&
    task.dueDate !== null &&
    Date.parse(task.dueDate) < now
  )
}

export function DashboardPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState<TaskStatus | ''>('')
  const [priority, setPriority] = useState<TaskPriority | ''>('')
  const [assigneeId, setAssigneeId] = useState('')
  const usersQuery = useUsers()
  const now = useCurrentTime()

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      250,
    )
    return () => window.clearTimeout(timeout)
  }, [search])

  const filters: TaskFilters = {
    q: debouncedSearch || undefined,
    status: status || undefined,
    priority: priority || undefined,
    assigneeId: assigneeId || undefined,
  }
  const filtersActive = Boolean(
    search.trim() || status || priority || assigneeId,
  )
  const serverFiltersActive = Boolean(
    debouncedSearch || status || priority || assigneeId,
  )
  const searchIsSettled = debouncedSearch === search.trim()
  const allTasksQuery = useAllTasks()
  const filteredTasksQuery = useFilteredTasks(filters, serverFiltersActive)
  const filterResultsPending =
    filtersActive &&
    (!searchIsSettled ||
      (serverFiltersActive && filteredTasksQuery.isPending))
  const activitiesQuery = useRecentTaskActivities()
  const allTasks = allTasksQuery.data ?? []
  const matchingTasks = serverFiltersActive
    ? filteredTasksQuery.data ?? []
    : allTasks
  const overdueTasks = allTasks
    .filter((task): task is Task & { dueDate: string } =>
      isOverdue(task, now),
    )
    .sort((left, right) => Date.parse(left.dueDate) - Date.parse(right.dueDate))
    .slice(0, 5)
  const values: Record<(typeof cards)[number]['key'], number> = {
    all: allTasks.length,
    open: allTasks.filter((task) => task.status === 'OPEN').length,
    progress: allTasks.filter((task) => task.status === 'IN_PROGRESS').length,
    completed: allTasks.filter((task) => task.status === 'COMPLETED').length,
    overdue: overdueTasks.length,
  }

  function clearFilters() {
    setSearch('')
    setDebouncedSearch('')
    setStatus('')
    setPriority('')
    setAssigneeId('')
  }

  return (
    <>
      <PageHeader
        eyebrow="YOUR WORKSPACE"
        title="Good work starts here."
        description="A clear view of what your team is working on."
        action={
          <Link to="/tasks/new" className="button button-primary">
            <Plus size={17} />
            Create task
          </Link>
        }
      />

      <section className="dashboard-filter-panel" aria-label="Filter dashboard tasks">
        <div className="dashboard-filter-heading">
          <div>
            <strong>Find tasks</strong>
            <span>Filters and search are applied on the server.</span>
          </div>
          {filtersActive && (
            <button type="button" className="clear-filter" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
        <div className="dashboard-filters">
          <label className="dashboard-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search task titles and descriptions"
              aria-label="Search dashboard tasks"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
              >
                <X size={15} />
              </button>
            )}
          </label>
          <label className="dashboard-select">
            <span className="sr-only">Filter by status</span>
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as TaskStatus | '')
              }
            >
              {statusOptions.map((option) => (
                <option value={option.value} key={option.label}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="dashboard-select">
            <span className="sr-only">Filter by priority</span>
            <select
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as TaskPriority | '')
              }
            >
              {priorityOptions.map((option) => (
                <option value={option.value} key={option.label}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="dashboard-select">
            <span className="sr-only">Filter by assignee</span>
            <select
              value={assigneeId}
              disabled={usersQuery.isPending || usersQuery.isError}
              onChange={(event) => setAssigneeId(event.target.value)}
            >
              <option value="">
                {usersQuery.isPending
                  ? 'Loading assignees…'
                  : usersQuery.isError
                    ? 'Assignees unavailable'
                    : 'All assignees'}
              </option>
              {(usersQuery.data ?? []).map((user) => (
                <option value={user.id} key={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {usersQuery.isError && (
          <p className="dashboard-filter-error" role="status">
            Assignees could not be loaded: {getErrorMessage(usersQuery.error)}
          </p>
        )}
        {usersQuery.isSuccess && usersQuery.data.length === 0 && (
          <p className="dashboard-filter-error">
            Add team members to assign tasks. <Link to="/team">Manage team</Link>
          </p>
        )}
      </section>

      {allTasksQuery.isPending ? (
        <LoadingState label="Loading workspace totals…" />
      ) : allTasksQuery.isError ? (
        <ErrorState
          message={getErrorMessage(allTasksQuery.error)}
          onRetry={() => void allTasksQuery.refetch()}
        />
      ) : (
        <>
          <section className="stats-grid" aria-label="Task overview">
            {cards.map(({ key, label, icon: Icon, color }) => (
              <article className={`stat-card stat-${color}`} key={key}>
                <div className="stat-top">
                  <span>{label}</span>
                  <span className="stat-icon">
                    <Icon size={18} strokeWidth={1.9} />
                  </span>
                </div>
                <strong className="stat-value">{values[key]}</strong>
                <span className="stat-footnote">
                  {key === 'overdue'
                    ? 'Needs attention'
                    : 'Across your workspace'}
                </span>
              </article>
            ))}
          </section>

          {filtersActive && (
            <section className="dashboard-section">
              <div className="section-title-row">
                <div>
                  <p className="eyebrow">FILTER RESULTS</p>
                  <h2>Matching tasks</h2>
                </div>
                {!filterResultsPending && !filteredTasksQuery.isError && (
                  <span className="activity-feed-caption">
                    {matchingTasks.length} {matchingTasks.length === 1 ? 'task' : 'tasks'}
                  </span>
                )}
              </div>
              {filterResultsPending ? (
                <LoadingState label="Searching tasks…" />
              ) : filteredTasksQuery.isError ? (
                <ErrorState
                  message={getErrorMessage(filteredTasksQuery.error)}
                  onRetry={() => void filteredTasksQuery.refetch()}
                />
              ) : matchingTasks.length === 0 ? (
                <div className="surface-card">
                  <EmptyState
                    title="No matching tasks"
                    description="Try a different search or adjust the selected filters."
                  />
                </div>
              ) : (
                <div className="surface-card">
                  <TaskTable tasks={matchingTasks} users={usersQuery.data ?? []} />
                </div>
              )}
            </section>
          )}

          <section className="dashboard-section">
            <div className="section-title-row">
              <div>
                <p className="eyebrow">NEEDS ATTENTION</p>
                <h2>Overdue tasks</h2>
              </div>
              <Link to="/tasks" className="button button-quiet">
                View all tasks <ArrowRight size={16} />
              </Link>
            </div>
            {overdueTasks.length === 0 ? (
              <div className="surface-card">
                <EmptyState
                  title="You’re on track"
                  description="There are no overdue tasks in your workspace."
                />
              </div>
            ) : (
              <div className="surface-card">
                <TaskTable tasks={overdueTasks} users={usersQuery.data ?? []} />
              </div>
            )}
          </section>
        </>
      )}

      <section className="dashboard-section recent-activity-section">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">THE PAPER TRAIL</p>
            <h2>Recent activity</h2>
          </div>
          <span className="activity-feed-caption">Latest task updates</span>
        </div>
        <div className="surface-card activity-feed-card">
          {activitiesQuery.isPending ? (
            <LoadingState label="Loading recent activity…" />
          ) : activitiesQuery.isError ? (
            <ErrorState
              message={getErrorMessage(activitiesQuery.error)}
              onRetry={() => void activitiesQuery.refetch()}
            />
          ) : activitiesQuery.data.length === 0 ? (
            <EmptyState
              title="No activity yet"
              description="Task creation and updates will show up here."
            />
          ) : (
            <ol className="dashboard-activity-list">
              {activitiesQuery.data.map((activity) => (
                <li className="dashboard-activity-item" key={activity.id}>
                  <span
                    className={`dashboard-activity-marker activity-${activity.type.toLowerCase()}`}
                    aria-hidden="true"
                  />
                  <p>
                    <strong>{activity.actorName ?? 'A teammate'}</strong>{' '}
                    {activityLabels[activity.type]}{' '}
                    <Link
                      to="/tasks/$taskId"
                      params={{ taskId: activity.taskId }}
                    >
                      {activity.taskTitle}
                    </Link>
                  </p>
                  <time dateTime={activity.createdAt}>
                    {new Date(activity.createdAt).toLocaleString()}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>

      <section className="dashboard-tip">
        <span className="tip-mark">✦</span>
        <div>
          <strong>Small steps, steady progress.</strong>
          <p>
            Keep tasks focused and priorities clear so everyone knows what to
            do next.
          </p>
        </div>
        <Link to="/tasks" className="tip-link">
          Explore your tasks <ArrowRight size={15} />
        </Link>
      </section>
    </>
  )
}
