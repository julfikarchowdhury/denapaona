import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import { Layout } from './components/Layout'
import { I18nProvider } from './i18n/I18nProvider'
import { CashboxPage } from './pages/CashboxPage'
import { HomePage } from './pages/HomePage'
import { PartyPage } from './pages/PartyPage'

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/party/:id', element: <PartyPage /> },
      { path: '/cashbox', element: <CashboxPage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

export default function App() {
  return (
    <I18nProvider>
      <RouterProvider router={router} />
    </I18nProvider>
  )
}
