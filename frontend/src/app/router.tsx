import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { AppLayout } from './layout'
import { DashboardPage } from '../pages/dashboard'
import { TasksPage } from '../pages/tasks'
import { CreateTaskPage } from '../pages/task-create'
import { TaskDetailsPage } from '../pages/task-details'
import { EditTaskPage } from '../pages/task-edit'
import { KanbanPage } from '../pages/kanban'
import { TeamPage } from '../pages/team'

const rootRoute = createRootRoute({ component: AppLayout })

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: DashboardPage,
})

const tasksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  component: TasksPage,
})

const kanbanRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/board',
  component: KanbanPage,
})

const teamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/team',
  component: TeamPage,
})

const createTaskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks/new',
  component: CreateTaskPage,
})

const taskDetailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks/$taskId',
  component: TaskDetailsPage,
})

const editTaskRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks/$taskId/edit',
  component: EditTaskPage,
})

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  kanbanRoute,
  teamRoute,
  tasksRoute,
  createTaskRoute,
  taskDetailsRoute,
  editTaskRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
