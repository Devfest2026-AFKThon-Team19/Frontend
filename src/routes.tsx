import { createBrowserRouter } from 'react-router'
import { LoginPage } from '@/auth/LoginPage'
import { ProtectedRoute } from '@/auth/ProtectedRoute'
import { SignupPage } from '@/auth/SignupPage'
import { HomePage } from '@/pages/HomePage'

export const routes = [
  { path: '/login', Component: LoginPage },
  { path: '/signup', Component: SignupPage },
  {
    Component: ProtectedRoute,
    children: [{ path: '/', Component: HomePage }],
  },
]

export const router = createBrowserRouter(routes)
