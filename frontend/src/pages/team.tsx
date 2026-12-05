import { useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
import { getErrorMessage } from '../api/errors'
import { useCreateUser, useUsers } from '../api/queries'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/common'

export function TeamPage() {
  const usersQuery = useUsers()
  const createUser = useCreateUser()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    createUser.mutate(
      { name: name.trim(), email: email.trim() },
      {
        onSuccess: () => {
          setName('')
          setEmail('')
        },
      },
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="WORKSPACE PEOPLE"
        title="Team members"
        description="Add the people who can own and collaborate on tasks."
      />

      <section className="surface-card team-create-card" aria-labelledby="team-create-heading">
        <div className="detail-card-heading">
          <span className="detail-card-icon"><UserPlus size={17} /></span>
          <div>
            <h2 id="team-create-heading">Add a teammate</h2>
            <p className="page-description">Names and emails must be unique in this workspace.</p>
          </div>
        </div>
        <form className="team-create-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Name <b>*</b></span>
            <input
              autoComplete="name"
              maxLength={120}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Rahul Sharma"
            />
          </label>
          <label className="field">
            <span>Email <b>*</b></span>
            <input
              autoComplete="email"
              maxLength={320}
              required
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
            />
          </label>
          <button type="submit" className="button button-primary" disabled={createUser.isPending}>
            <UserPlus size={16} />
            {createUser.isPending ? 'Adding…' : 'Add teammate'}
          </button>
        </form>
        {createUser.isError && (
          <p className="form-error" role="alert">
            Couldn’t add this teammate: {getErrorMessage(createUser.error)}
          </p>
        )}
      </section>

      <section className="dashboard-section team-members-section">
        <div className="section-title-row">
          <div>
            <p className="eyebrow">ASSIGNMENT OPTIONS</p>
            <h2>People in this workspace</h2>
          </div>
          {usersQuery.data && (
            <span className="activity-feed-caption">
              {usersQuery.data.length} {usersQuery.data.length === 1 ? 'member' : 'members'}
            </span>
          )}
        </div>
        {usersQuery.isPending ? (
          <LoadingState label="Loading team members…" />
        ) : usersQuery.isError ? (
          <ErrorState
            message={getErrorMessage(usersQuery.error)}
            onRetry={() => void usersQuery.refetch()}
          />
        ) : usersQuery.data.length === 0 ? (
          <div className="surface-card">
            <EmptyState
              title="Your team starts here"
              description="Add a teammate above to make them available as a task assignee."
            />
          </div>
        ) : (
          <div className="surface-card team-member-list">
            {usersQuery.data.map((user) => (
              <article className="team-member-row" key={user.id}>
                <span className="team-member-avatar" aria-hidden="true">
                  {user.name.trim().charAt(0).toUpperCase()}
                </span>
                <div>
                  <strong>{user.name}</strong>
                  <span>{user.email}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}
