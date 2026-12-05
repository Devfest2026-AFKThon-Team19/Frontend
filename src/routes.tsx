import { createBrowserRouter } from 'react-router'
import { LoginPage } from '@/auth/LoginPage'
import { SignupPage } from '@/auth/SignupPage'
import { ApplicationsPage } from '@/pages/ApplicationsPage'
import { CoachingPage } from '@/pages/CoachingPage'
import { StartPage } from '@/pages/StartPage'

export const routes = [
  { path: '/', Component: StartPage },
  { path: '/applications/:id', Component: CoachingPage },
  { path: '/applications', Component: ApplicationsPage },
  { path: '/login', Component: LoginPage },
  { path: '/signup', Component: SignupPage },
]

export const router = createBrowserRouter(routes)
