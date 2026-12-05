import { useState, type FormEvent } from 'react'
import { ArrowLeft, CalendarDays, Save } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import type { CreateTaskInput, Task, TaskPriority, TaskStatus, User } from '../api/client'

const statuses: TaskStatus[] = ['OPEN', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED']
const priorities: TaskPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']

function toInputDate(value: string | null | undefined): string {
  return value ? new Date(value).toISOString().slice(0, 10) : ''
}

export function TaskForm({
  initialTask,
  users,
  isSaving,
  error,
  submitLabel,
  onSubmit,
}: {
  initialTask?: Task
  users: User[]
  isSaving: boolean
  error?: string
  submitLabel: string
  onSubmit: (input: CreateTaskInput) => Promise<void>
}) {
  const [title, setTitle] = useState(initialTask?.title ?? '')
  const [description, setDescription] = useState(initialTask?.description ?? '')
  const [status, setStatus] = useState<TaskStatus>(initialTask?.status ?? 'OPEN')
  const [priority, setPriority] = useState<TaskPriority>(initialTask?.priority ?? 'MEDIUM')
  const [assigneeId, setAssigneeId] = useState(initialTask?.assigneeId ?? '')
  const [dueDate, setDueDate] = useState(toInputDate(initialTask?.dueDate))
  const [titleError, setTitleError] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setTitleError('Add a task title before saving.')
      return
    }

    setTitleError('')
    await onSubmit({
      title: trimmedTitle,
      description: description.trim() || null,
      status,
      priority,
      assigneeId: assigneeId || null,
      dueDate: dueDate ? `${dueDate}T23:59:59.999Z` : null,
    })
  }

  return (
    <form className="task-form" onSubmit={(event) => void handleSubmit(event)}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="form-section">
        <div className="form-section-heading">
          <span className="form-step">01</span>
          <div><h2>Task details</h2><p>Give the task a clear name and enough context.</p></div>
        </div>
        <label className="field">
          <span>Task title <b>*</b></span>
          <input
            autoFocus
            maxLength={255}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="e.g. Prepare launch checklist"
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? 'title-error' : undefined}
          />
          {titleError && <small id="title-error" className="field-error">{titleError}</small>}
        </label>
        <label className="field">
          <span>Description <small>Optional</small></span>
          <textarea
            maxLength={10000}
            rows={5}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Add notes, links, or details your teammates need…"
          />
        </label>
      </div>

      <div className="form-section">
        <div className="form-section-heading">
          <span className="form-step">02</span>
          <div><h2>Planning</h2><p>Set an owner, priority, and due date.</p></div>
        </div>
        <div className="form-grid">
          <label className="field">
            <span>Status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>
              {statuses.map((item) => <option value={item} key={item}>{item.replace('_', ' ')}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Priority</span>
            <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
              {priorities.map((item) => <option value={item} key={item}>{item}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Assignee</span>
            <select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
              <option value="">Unassigned</option>
              {users.map((user) => <option value={user.id} key={user.id}>{user.name}</option>)}
            </select>
            {users.length === 0 && (
              <small className="field-error">
                No team members yet. <Link to="/team">Add a teammate</Link>
              </small>
            )}
          </label>
          <label className="field">
            <span>Due date</span>
            <span className="input-with-icon">
              <CalendarDays size={16} aria-hidden="true" />
              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </span>
          </label>
        </div>
      </div>

      <div className="form-actions">
        <Link to="/tasks" className="button button-secondary"><ArrowLeft size={16} /> Cancel</Link>
        <button type="submit" className="button button-primary" disabled={isSaving}>
          <Save size={16} />
          {isSaving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
