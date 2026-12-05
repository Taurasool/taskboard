import { Link, useNavigate, useParams } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { getErrorMessage } from '../api/errors'
import { useTask, useUpdateTask, useUsers } from '../api/queries'
import { ErrorState, LoadingState, PageHeader } from '../components/common'
import { TaskForm } from '../components/task-form'
import type { CreateTaskInput } from '../api/client'

export function EditTaskPage() {
  const { taskId } = useParams({ from: '/tasks/$taskId/edit' })
  const navigate = useNavigate()
  const taskQuery = useTask(taskId)
  const usersQuery = useUsers()
  const updateTask = useUpdateTask(taskId)

  async function handleSubmit(input: CreateTaskInput) {
    await updateTask.mutateAsync(input)
    await navigate({ to: '/tasks/$taskId', params: { taskId } })
  }

  return (
    <>
      <div className="back-link-row">
        <Link to="/tasks/$taskId" params={{ taskId }} className="back-link"><ArrowLeft size={16} />Back to task</Link>
      </div>
      {taskQuery.isPending ? (
        <LoadingState label="Loading task…" />
      ) : taskQuery.isError ? (
        <ErrorState message={getErrorMessage(taskQuery.error)} onRetry={() => void taskQuery.refetch()} />
      ) : (
        <>
          <PageHeader
            eyebrow="TASK DETAILS"
            title="Edit task"
            description="Update the details and keep everyone on the same page."
          />
          {usersQuery.isError && (
            <div className="form-user-warning" role="status">
              Team members could not be loaded: {getErrorMessage(usersQuery.error)}.
              <button type="button" className="text-button" onClick={() => void usersQuery.refetch()}>Retry</button>
            </div>
          )}
          <div className="form-layout">
            <TaskForm
              key={taskQuery.data.id}
              initialTask={taskQuery.data}
              users={usersQuery.data ?? []}
              isSaving={updateTask.isPending}
              error={updateTask.isError ? getErrorMessage(updateTask.error) : undefined}
              submitLabel="Save changes"
              onSubmit={handleSubmit}
            />
            <aside className="form-aside edit-aside">
              <div className="aside-accent" />
              <p className="eyebrow">KEEP IT CURRENT</p>
              <h2>Plans can change.</h2>
              <p className="aside-description">Update the owner, due date, or status whenever the work takes a new direction. Your team will see the latest details on the board.</p>
              <span className="aside-task-id">TASK · {taskQuery.data.id.slice(0, 8).toUpperCase()}</span>
            </aside>
          </div>
        </>
      )}
    </>
  )
}
