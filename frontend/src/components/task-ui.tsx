import { Link } from '@tanstack/react-router'
import { ArrowUpRight, CalendarDays, CircleUserRound, Trash2 } from 'lucide-react'
import { useCurrentTime } from '../hooks/use-current-time'
import type { Task, TaskPriority, TaskStatus, User } from '../api/client'

const statusLabels: Record<TaskStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  BLOCKED: 'Blocked',
  COMPLETED: 'Completed',
}

const priorityLabels: Record<TaskPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`badge status-badge status-${status.toLowerCase()}`}>
      <span className="badge-dot" />
      {statusLabels[status]}
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`badge priority-badge priority-${priority.toLowerCase()}`}>
      <span className="priority-mark" aria-hidden="true">↑</span>
      {priorityLabels[priority]}
    </span>
  )
}

export function Assignee({
  assigneeId,
  users,
}: {
  assigneeId: string | null
  users: User[]
}) {
  const user = users.find((item) => item.id === assigneeId)
  if (!user) {
    return (
      <span className="assignee unassigned">
        <CircleUserRound size={27} aria-hidden="true" />
        <span>{assigneeId ? 'Unknown member' : 'Unassigned'}</span>
      </span>
    )
  }

  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase()

  return (
    <span className="assignee">
      <span className="avatar">{initials}</span>
      <span className="assignee-name" title={user.email}>{user.name}</span>
    </span>
  )
}

export function DueDate({
  dueDate,
  status,
  now,
}: {
  dueDate: string | null
  status: TaskStatus
  now: number
}) {
  if (!dueDate) {
    return <span className="due-date due-none">No due date</span>
  }

  const date = new Date(dueDate)
  const overdue = now > 0 && status !== 'COMPLETED' && date.getTime() < now
  return (
    <span className={`due-date${overdue ? ' overdue' : ''}`}>
      <CalendarDays size={14} aria-hidden="true" />
      {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
      {overdue && <span className="overdue-label">Overdue</span>}
    </span>
  )
}

export function TaskTable({
  tasks,
  users,
  onDelete,
  deletingId,
}: {
  tasks: Task[]
  users: User[]
  onDelete?: (task: Task) => void
  deletingId?: string
}) {
  const now = useCurrentTime()

  return (
    <div className="table-scroll">
      <table className="task-table">
        <thead>
          <tr>
            <th scope="col">Task</th>
            <th scope="col">Status</th>
            <th scope="col">Priority</th>
            <th scope="col">Assignee</th>
            <th scope="col">Due date</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id}>
              <td className="task-title-cell">
                <Link
                  to="/tasks/$taskId"
                  params={{ taskId: task.id }}
                  className="task-title-link"
                >
                  <span>{task.title}</span>
                  {task.description && (
                    <small>{task.description}</small>
                  )}
                </Link>
              </td>
              <td><StatusBadge status={task.status} /></td>
              <td><PriorityBadge priority={task.priority} /></td>
              <td><Assignee assigneeId={task.assigneeId} users={users} /></td>
              <td><DueDate dueDate={task.dueDate} status={task.status} now={now} /></td>
              <td className="row-actions">
                <Link
                  to="/tasks/$taskId"
                  params={{ taskId: task.id }}
                  className="icon-button"
                  aria-label={`View ${task.title}`}
                  title="View task"
                >
                  <ArrowUpRight size={17} />
                </Link>
                {onDelete && (
                  <button
                    type="button"
                    className="icon-button danger-hover"
                    aria-label={`Delete ${task.title}`}
                    title="Delete task"
                    disabled={deletingId === task.id}
                    onClick={() => onDelete(task)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
