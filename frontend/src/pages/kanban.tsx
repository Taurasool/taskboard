import { Link } from '@tanstack/react-router'
import { ArrowRight, Columns3, Plus } from 'lucide-react'
import type { Task, TaskStatus, User } from '../api/client'
import { getErrorMessage } from '../api/errors'
import {
  useAllTasks,
  useTasksByStatus,
  useUpdateTaskStatus,
  useUsers,
} from '../api/queries'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/common'
import { Assignee, DueDate, PriorityBadge } from '../components/task-ui'
import { useCurrentTime } from '../hooks/use-current-time'

const columns: {
  status: TaskStatus
  title: string
  color: string
  marker: string
}[] = [
  { status: 'OPEN', title: 'Open', color: 'open', marker: '○' },
  { status: 'IN_PROGRESS', title: 'In progress', color: 'progress', marker: '◷' },
  { status: 'BLOCKED', title: 'Blocked', color: 'blocked', marker: '!' },
  { status: 'COMPLETED', title: 'Completed', color: 'completed', marker: '✓' },
]

function KanbanCard({ task, users, now }: { task: Task; users: ReturnType<typeof useUsers>['data']; now: number }) {
  const updateStatus = useUpdateTaskStatus(task.id)

  function changeStatus(status: TaskStatus) {
    if (status !== task.status) updateStatus.mutate(status)
  }

  return (
    <article className={`kanban-card${updateStatus.isPending ? ' kanban-card-saving' : ''}`}>
      <div className="kanban-card-top">
        <PriorityBadge priority={task.priority} />
        <span className="kanban-card-menu" aria-hidden="true">•••</span>
      </div>
      <Link to="/tasks/$taskId" params={{ taskId: task.id }} className="kanban-task-title">
        {task.title}
      </Link>
      {task.description && <p className="kanban-task-description">{task.description}</p>}
      <div className="kanban-card-meta">
        <Assignee assigneeId={task.assigneeId} users={users ?? []} />
        <DueDate dueDate={task.dueDate} status={task.status} now={now} />
      </div>
      <label className="kanban-status-control">
        <span>Move to</span>
        <select
          aria-label={`Change status for ${task.title}`}
          value={task.status}
          disabled={updateStatus.isPending}
          onChange={(event) => changeStatus(event.target.value as TaskStatus)}
        >
          {columns.map((column) => (
            <option key={column.status} value={column.status}>{column.title}</option>
          ))}
        </select>
        {updateStatus.isPending && <span className="kanban-saving-label" role="status">Saving…</span>}
      </label>
      {updateStatus.isError && (
        <div className="kanban-card-error" role="alert">
          <span>{getErrorMessage(updateStatus.error)}</span>
          <button
            type="button"
            onClick={() => updateStatus.mutate(updateStatus.variables)}
            disabled={!updateStatus.variables}
          >
            Retry
          </button>
        </div>
      )}
    </article>
  )
}

function KanbanColumn({
  column,
  users,
  now,
}: {
  column: (typeof columns)[number]
  users: User[]
  now: number
}) {
  const tasksQuery = useTasksByStatus(column.status)
  const tasks = tasksQuery.data ?? []

  return (
    <section className={`kanban-column column-${column.color}`} aria-labelledby={`column-${column.status}`}>
      <header className="kanban-column-header">
        <div className="kanban-column-title">
          <span className="column-marker" aria-hidden="true">{column.marker}</span>
          <h2 id={`column-${column.status}`}>{column.title}</h2>
          <span className="column-count">{tasks.length}</span>
        </div>
        {column.status === 'OPEN' && (
          <Link to="/tasks/new" className="column-add" aria-label="Create task" title="Create task"><Plus size={16} /></Link>
        )}
      </header>
      <div className="kanban-card-list">
        {tasks.length === 0 ? (
          <div className="kanban-empty">No tasks here yet</div>
        ) : (
          tasks.map((task) => (
            <KanbanCard key={task.id} task={task} users={users} now={now} />
          ))
        )}
      </div>
    </section>
  )
}

export function KanbanPage() {
  const tasksQuery = useAllTasks()
  const usersQuery = useUsers()
  const now = useCurrentTime()
  const tasks = tasksQuery.data ?? []

  return (
    <>
      <PageHeader
        eyebrow="TEAM WORKFLOW"
        title="Kanban board"
        description="See every task by status and move work forward as it changes."
        action={<Link to="/tasks/new" className="button button-primary"><Plus size={17} />Create task</Link>}
      />

      {tasksQuery.isPending ? (
        <LoadingState label="Loading your board…" />
      ) : tasksQuery.isError ? (
        <ErrorState message={getErrorMessage(tasksQuery.error)} onRetry={() => void tasksQuery.refetch()} />
      ) : tasks.length === 0 ? (
        <div className="surface-card">
          <EmptyState
            title="Your board is ready"
            description="Create a task to see it appear in the Open column."
            action={<Link to="/tasks/new" className="button button-primary"><Plus size={16} />Create a task</Link>}
          />
        </div>
      ) : (
        <>
          {usersQuery.isError && (
            <div className="inline-notice kanban-user-warning" role="status">
              Assignee details could not be loaded: {getErrorMessage(usersQuery.error)}
            </div>
          )}
          <div className="kanban-board" aria-label="Tasks grouped by status">
            {columns.map((column) => (
              <KanbanColumn
                key={column.status}
                column={column}
                users={usersQuery.data ?? []}
                now={now}
              />
            ))}
          </div>
          <p className="kanban-footnote">
            <Columns3 size={15} aria-hidden="true" />
            Status changes save to the task history and refresh your dashboard.
            <Link to="/" className="kanban-dashboard-link">Go to dashboard <ArrowRight size={14} /></Link>
          </p>
        </>
      )}
    </>
  )
}
