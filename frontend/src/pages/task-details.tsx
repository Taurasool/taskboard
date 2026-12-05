import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft, CalendarDays, Clock3, Pencil, Trash2 } from 'lucide-react'
import type { TaskActivity, TaskStatus, User } from '../api/client'
import { getErrorMessage } from '../api/errors'
import { useAssignTask, useDeleteTask, useTask, useTaskActivities, useUpdateTaskStatus, useUsers } from '../api/queries'
import { ErrorState, LoadingState, PageHeader } from '../components/common'
import { DueDate, PriorityBadge } from '../components/task-ui'
import { useCurrentTime } from '../hooks/use-current-time'

const statuses: TaskStatus[] = ['OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED']

function activityDescription(type: string): string {
  const descriptions: Record<string, string> = {
    CREATED: 'Task created',
    UPDATED: 'Task details updated',
    STATUS_CHANGED: 'Status changed',
    PRIORITY_CHANGED: 'Priority changed',
    ASSIGNEE_CHANGED: 'Assignee changed',
    DUE_DATE_CHANGED: 'Due date changed',
  }
  return descriptions[type] ?? type.replaceAll('_', ' ').toLowerCase()
}

function formatActivityValue(
  field: string,
  value: unknown,
  users: User[],
): string {
  if (value === null || value === undefined) {
    return field === 'assigneeId' ? 'Unassigned' : 'None'
  }
  if (field === 'assigneeId' && typeof value === 'string') {
    return users.find((user) => user.id === value)?.name ?? 'Unknown teammate'
  }
  if (field === 'status' && typeof value === 'string') {
    return value.replaceAll('_', ' ').toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase())
  }
  if (field === 'priority' && typeof value === 'string') {
    return value.charAt(0) + value.slice(1).toLowerCase()
  }
  if (field === 'dueDate' && typeof value === 'string') {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString()
  }
  if (typeof value === 'string') return value
  return String(value)
}

function activityDetails(activity: TaskActivity, users: User[]): string {
  const changes = activity.details.changes
  if (typeof changes === 'object' && changes !== null) {
    return Object.entries(changes)
      .map(([field, change]) => {
        if (typeof change !== 'object' || change === null || !('from' in change) || !('to' in change)) {
          return ''
        }
        if (field === 'description') return 'Description updated'
        const label = field === 'assigneeId'
          ? 'Assignee'
          : field === 'dueDate'
            ? 'Due date'
            : field.charAt(0).toUpperCase() + field.slice(1)
        const from = formatActivityValue(field, change.from, users)
        const to = formatActivityValue(field, change.to, users)
        return `${label}: ${from} → ${to}`
      })
      .filter(Boolean)
      .join(' · ')
  }

  const title = activity.details.title
  return activity.type === 'CREATED' && typeof title === 'string'
    ? `“${title}”`
    : ''
}

export function TaskDetailsPage() {
  const { taskId } = useParams({ from: '/tasks/$taskId' })
  const navigate = useNavigate()
  const taskQuery = useTask(taskId)
  const usersQuery = useUsers()
  const activitiesQuery = useTaskActivities(taskId)
  const updateStatus = useUpdateTaskStatus(taskId)
  const assignTask = useAssignTask(taskId)
  const deleteTask = useDeleteTask()
  const now = useCurrentTime()
  const users = usersQuery.data ?? []

  async function handleDelete() {
    if (!taskQuery.data || !window.confirm(`Delete “${taskQuery.data.title}”? This cannot be undone.`)) return
    await deleteTask.mutateAsync(taskId)
    await navigate({ to: '/tasks' })
  }

  return (
    <>
      <div className="back-link-row">
        <Link to="/tasks" className="back-link"><ArrowLeft size={16} />All tasks</Link>
      </div>
      {taskQuery.isPending ? (
        <LoadingState label="Loading task details…" />
      ) : taskQuery.isError ? (
        <ErrorState message={getErrorMessage(taskQuery.error)} onRetry={() => void taskQuery.refetch()} />
      ) : (
        <>
          <PageHeader
            eyebrow="TASK DETAILS"
            title={taskQuery.data.title}
            description="Task details, ownership, and recent activity."
            action={(
              <div className="detail-actions">
                <Link to="/tasks/$taskId/edit" params={{ taskId }} className="button button-secondary"><Pencil size={16} />Edit task</Link>
                <button type="button" className="button button-danger" onClick={() => void handleDelete()} disabled={deleteTask.isPending}>
                  <Trash2 size={16} />{deleteTask.isPending ? 'Deleting…' : 'Delete'}
                </button>
              </div>
            )}
          />
          {deleteTask.isError && <div className="inline-error" role="alert">Couldn’t delete this task: {getErrorMessage(deleteTask.error)}</div>}
          <div className="details-grid">
            <div className="details-main">
              <section className="surface-card detail-description-card">
                <div className="detail-card-heading"><span className="detail-card-icon"><Pencil size={17} /></span><h2>Description</h2></div>
                <p className={taskQuery.data.description ? 'task-description' : 'muted-copy'}>
                  {taskQuery.data.description || 'No description has been added yet.'}
                </p>
                <div className="detail-timestamps">
                  <span><CalendarDays size={15} />Created {new Date(taskQuery.data.createdAt).toLocaleDateString()}</span>
                  <span><Clock3 size={15} />Updated {new Date(taskQuery.data.updatedAt).toLocaleDateString()}</span>
                </div>
              </section>

              <section className="surface-card activity-card">
                <div className="section-title-row activity-heading">
                  <div><p className="eyebrow">THE PAPER TRAIL</p><h2>Activity</h2></div>
                  {activitiesQuery.data && <span className="activity-count">{activitiesQuery.data.length} updates</span>}
                </div>
                {activitiesQuery.isPending ? (
                  <LoadingState label="Loading activity…" />
                ) : activitiesQuery.isError ? (
                  <ErrorState message={getErrorMessage(activitiesQuery.error)} onRetry={() => void activitiesQuery.refetch()} />
                ) : activitiesQuery.data.length === 0 ? (
                  <p className="muted-copy">No activity has been recorded for this task yet.</p>
                ) : (
                  <ol className="activity-list">
                    {activitiesQuery.data.map((activity) => {
                      const actor = users.find((user) => user.id === activity.actorUserId)
                      const detail = activityDetails(activity, users)
                      return (
                        <li key={activity.id} className="activity-item">
                          <span className={`activity-dot activity-${activity.type.toLowerCase()}`} />
                          <div className="activity-content">
                            <strong>{activityDescription(activity.type)}</strong>
                            {detail && <p>{detail}</p>}
                            <small>{actor ? `${actor.name} · ` : ''}{new Date(activity.createdAt).toLocaleString()}</small>
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                )}
              </section>
            </div>

            <aside className="details-sidebar">
              <section className="surface-card properties-card">
                <div className="detail-card-heading"><span className="detail-card-icon"><Clock3 size={17} /></span><h2>Properties</h2></div>
                <label className="property-field">
                  <span>Status</span>
                  <select
                    value={taskQuery.data.status}
                    disabled={updateStatus.isPending}
                    onChange={(event) => updateStatus.mutate(event.target.value as TaskStatus)}
                  >
                    {statuses.map((status) => <option value={status} key={status}>{status.replace('_', ' ')}</option>)}
                  </select>
                </label>
                <div className="property-field"><span>Priority</span><PriorityBadge priority={taskQuery.data.priority} /></div>
                <label className="property-field">
                  <span>Assignee</span>
                  <select
                    value={taskQuery.data.assigneeId ?? ''}
                    disabled={assignTask.isPending || usersQuery.isError}
                    onChange={(event) => assignTask.mutate(event.target.value || null)}
                  >
                    <option value="">Unassigned</option>
                    {users.map((user) => <option value={user.id} key={user.id}>{user.name}</option>)}
                  </select>
                </label>
                <div className="property-field"><span>Due date</span><DueDate dueDate={taskQuery.data.dueDate} status={taskQuery.data.status} now={now} /></div>
                {usersQuery.isError && <p className="field-error">Couldn’t load team members: {getErrorMessage(usersQuery.error)}</p>}
                {usersQuery.isSuccess && users.length === 0 && (
                  <p className="field-error">
                    No team members yet. <Link to="/team">Add a teammate</Link> to assign this task.
                  </p>
                )}
                {updateStatus.isError && <p className="field-error" role="alert">{getErrorMessage(updateStatus.error)}</p>}
                {assignTask.isError && <p className="field-error" role="alert">{getErrorMessage(assignTask.error)}</p>}
              </section>
              <div className="details-note">
                <span>✦</span>
                <p>Good collaboration starts with clear ownership. Keep the task up to date as work progresses.</p>
              </div>
            </aside>
          </div>
        </>
      )}
    </>
  )
}
