import { Link, Outlet } from '@tanstack/react-router'
import { CheckSquare2, CircleHelp, Columns3, LayoutDashboard, ListTodo, Plus, Users } from 'lucide-react'

const navigation = [
  { to: '/' as const, label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/board' as const, label: 'Kanban board', icon: Columns3, exact: true },
  { to: '/tasks' as const, label: 'All tasks', icon: ListTodo, exact: false },
  { to: '/team' as const, label: 'Team', icon: Users, exact: true },
]

export function AppLayout() {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-mark"><CheckSquare2 size={21} strokeWidth={2.5} /></span>
          <span>taskflow<span className="brand-period">.</span></span>
        </Link>

        <div className="workspace-switcher">
          <span className="workspace-avatar">W</span>
          <span className="workspace-name">
            <strong>Workspace</strong>
            <small>Team board</small>
          </span>
          <span className="switcher-caret">⌄</span>
        </div>

        <p className="nav-heading">WORKSPACE</p>
        <nav className="primary-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, exact }) => (
            <Link
              key={label}
              to={to}
              activeOptions={{ exact }}
              activeProps={{ className: 'nav-link active' }}
              className="nav-link"
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </Link>
          ))}
          <Link to="/tasks/new" className="nav-link">
            <Plus size={18} strokeWidth={1.8} />
            <span>Create task</span>
          </Link>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <span className="help-icon"><CircleHelp size={17} /></span>
            <div>
              <strong>Need a hand?</strong>
              <small>Keep your team moving.</small>
            </div>
          </div>
          <div className="profile-card">
            <span className="profile-avatar">TF</span>
            <span className="profile-copy">
              <strong>Team workspace</strong>
              <small>Collaborative board</small>
            </span>
            <span className="profile-menu" aria-hidden="true">•••</span>
          </div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span>/</span><strong>Board</strong></div>
          <div className="topbar-actions">
            <span className="topbar-context">Collaborative task board</span>
            <Link to="/tasks/new" className="button button-primary topbar-create">
              <Plus size={17} />
              <span>New task</span>
            </Link>
          </div>
        </header>
        <main className="main-content"><Outlet /></main>
        <footer className="app-footer">
          <span>Taskflow</span>
          <span>Teamwork, in good flow.</span>
        </footer>
      </div>
    </div>
  )
}
