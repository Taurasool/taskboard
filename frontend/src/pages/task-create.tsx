import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { getErrorMessage } from '../api/errors'
import { useCreateTask, useUsers } from '../api/queries'
import { LoadingState, PageHeader } from '../components/common'
import { TaskForm } from '../components/task-form'
import type { CreateTaskInput } from '../api/client'

export function CreateTaskPage() {
  const navigate = useNavigate()
  const usersQuery = useUsers()
  const createTask = useCreateTask()

  async function handleSubmit(input: CreateTaskInput) {
    const task = await createTask.mutateAsync(input)
    await navigate({ to: '/tasks/$taskId', params: { taskId: task.id } })
  }

  return (
    <>
      <div className="back-link-row">
        <Link to="/tasks" className="back-link"><ArrowLeft size={16} />Back to tasks</Link>
      </div>
      <PageHeader
        eyebrow="MAKE IT HAPPEN"
        title="Create a task"
        description="Capture the next step so your team can take it forward."
      />
      {usersQuery.isPending ? (
        <LoadingState label="Loading team members…" />
      ) : usersQuery.isError ? (
        <div className="form-user-warning" role="status">
          Team members could not be loaded: {getErrorMessage(usersQuery.error)}. You can still create an unassigned task.
          <button type="button" className="text-button" onClick={() => void usersQuery.refetch()}>Retry</button>
        </div>
      ) : null}
      <div className="form-layout">
        <TaskForm
          users={usersQuery.data ?? []}
          isSaving={createTask.isPending}
          error={createTask.isError ? getErrorMessage(createTask.error) : undefined}
          submitLabel="Create task"
          onSubmit={handleSubmit}
        />
        <aside className="form-aside">
          <div className="aside-accent" />
          <p className="eyebrow">A GOOD TASK HAS</p>
          <h2>A clear next step.</h2>
          <ul>
            <li><span>01</span><div><strong>A specific title</strong><small>Make the outcome easy to understand.</small></div></li>
            <li><span>02</span><div><strong>An owner</strong><small>Give someone a clear place to start.</small></div></li>
            <li><span>03</span><div><strong>A realistic date</strong><small>Keep deadlines visible and achievable.</small></div></li>
          </ul>
        </aside>
      </div>
    </>
  )
}
