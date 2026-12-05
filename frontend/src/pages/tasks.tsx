import { useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight, Filter, Plus, Search, X } from 'lucide-react'
import type { Task, TaskPriority, TaskStatus } from '../api/client'
import { getErrorMessage } from '../api/errors'
import { useDeleteTask, useTasks, useUsers } from '../api/queries'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/common'
import { TaskTable } from '../components/task-ui'

const statuses: { value: TaskStatus | ''; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'BLOCKED', label: 'Blocked' },
  { value: 'COMPLETED', label: 'Completed' },
]

const priorities: { value: TaskPriority | ''; label: string }[] = [
  { value: '', label: 'All priorities' },
  { value: 'LOW', label: 'Low priority' },
  { value: 'MEDIUM', label: 'Medium priority' },
  { value: 'HIGH', label: 'High priority' },
  { value: 'CRITICAL', label: 'Critical priority' },
]

export function TasksPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [status, setStatus] = useState<TaskStatus | ''>('')
  const [priority, setPriority] = useState<TaskPriority | ''>('')
  const [page, setPage] = useState(0)
  const usersQuery = useUsers()
  const deleteTask = useDeleteTask()

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(timeout)
  }, [search])

  const filters = {
    q: debouncedSearch || undefined,
    status: status || undefined,
    priority: priority || undefined,
    limit: 100,
    offset: page * 100,
  }
  const tasksQuery = useTasks(filters)
  const tasks = tasksQuery.data ?? []
  const activeFilters = Boolean(debouncedSearch || status || priority)

  function handleDelete(task: Task) {
    if (window.confirm(`Delete “${task.title}”? This cannot be undone.`)) {
      deleteTask.mutate(task.id)
    }
  }

  function clearFilters() {
    setSearch('')
    setDebouncedSearch('')
    setStatus('')
    setPriority('')
    setPage(0)
  }

  return (
    <>
      <PageHeader
        eyebrow="TASK MANAGEMENT"
        title="All tasks"
        description="Find the work, see who owns it, and keep it moving."
        action={<Link to="/tasks/new" className="button button-primary"><Plus size={17} />New task</Link>}
      />

      <section className="surface-card task-list-card">
        <div className="list-toolbar">
          <div className="toolbar-heading">
            <span className="toolbar-icon"><Filter size={17} /></span>
            <div><strong>Task list</strong><small>Search and filter your board</small></div>
          </div>
          <span className="result-count">
            {tasksQuery.isSuccess ? `${tasks.length ? page * 100 + 1 : 0}–${page * 100 + tasks.length}` : '—'} shown
          </span>
        </div>
        <div className="filter-bar">
          <label className="search-field">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setPage(0)
                setSearch(event.target.value)
              }}
              placeholder="Search task titles and descriptions"
              aria-label="Search tasks"
            />
            {search && <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search"><X size={15} /></button>}
          </label>
          <label className="filter-select">
            <span className="sr-only">Filter by status</span>
            <select value={status} onChange={(event) => {
              setPage(0)
              setStatus(event.target.value as TaskStatus | '')
            }}>
              {statuses.map((item) => <option value={item.value} key={item.label}>{item.label}</option>)}
            </select>
          </label>
          <label className="filter-select">
            <span className="sr-only">Filter by priority</span>
            <select value={priority} onChange={(event) => {
              setPage(0)
              setPriority(event.target.value as TaskPriority | '')
            }}>
              {priorities.map((item) => <option value={item.value} key={item.label}>{item.label}</option>)}
            </select>
          </label>
          {activeFilters && <button type="button" className="clear-filter" onClick={clearFilters}>Clear filters</button>}
        </div>

        {deleteTask.isError && (
          <div className="inline-error" role="alert">Couldn’t delete this task: {getErrorMessage(deleteTask.error)}</div>
        )}
        {tasksQuery.isPending ? (
          <LoadingState label="Loading tasks…" />
        ) : tasksQuery.isError ? (
          <ErrorState message={getErrorMessage(tasksQuery.error)} onRetry={() => void tasksQuery.refetch()} />
        ) : tasks.length === 0 ? (
          <EmptyState
            title={activeFilters ? 'No matching tasks' : 'Nothing on the board yet'}
            description={activeFilters ? 'Try a different search or clear the filters.' : 'Create a task to get the work moving.'}
            action={activeFilters
              ? <button type="button" className="button button-secondary" onClick={clearFilters}>Clear filters</button>
              : <Link to="/tasks/new" className="button button-primary"><Plus size={16} />Create a task</Link>}
          />
        ) : (
          <>
            <TaskTable
              tasks={tasks}
              users={usersQuery.data ?? []}
              onDelete={handleDelete}
              deletingId={deleteTask.isPending ? deleteTask.variables : undefined}
            />
            {usersQuery.isError && (
              <p className="inline-notice">Assignee details could not be loaded: {getErrorMessage(usersQuery.error)}</p>
            )}
            <div className="pagination">
              <span>Page {page + 1}{tasks.length === 100 ? ' · more results may be available' : ''}</span>
              <div>
                <button type="button" className="button button-secondary button-small" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>
                  <ChevronLeft size={15} />Previous
                </button>
                <button type="button" className="button button-secondary button-small" disabled={tasks.length < 100} onClick={() => setPage((value) => value + 1)}>
                  Next<ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </>
  )
}
