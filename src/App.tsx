import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ManagerRoute } from './components/ManagerRoute'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider } from './lib/AuthContext'
import { DashboardPage } from './pages/DashboardPage'
import { LoginPage } from './pages/LoginPage'
import { MyUseCasesPage } from './pages/MyUseCasesPage'
import { ReviewPage } from './pages/ReviewPage'
import { SignUpPage } from './pages/SignUpPage'
import { UseCaseFormPage } from './pages/UseCaseFormPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />

          {/* Behind login */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route index element={<MyUseCasesPage />} />
              <Route path="use-cases/new" element={<UseCaseFormPage />} />
              <Route path="use-cases/:id/edit" element={<UseCaseFormPage />} />

              {/* Managers only */}
              <Route element={<ManagerRoute />}>
                <Route path="review" element={<ReviewPage />} />
                <Route path="dashboard" element={<DashboardPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
