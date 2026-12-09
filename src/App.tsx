import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ScrollProgress } from '@/components/motion/ScrollProgress'
import { ScrollToTop } from '@/components/layout/ScrollToTop'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthProvider } from '@/features/auth/AuthContext'
import { LanguageProvider } from '@/i18n/LanguageProvider'
import AboutPage from '@/pages/AboutPage'
import HomePage from '@/pages/HomePage'
import HowItWorksPage from '@/pages/HowItWorksPage'
import LegalPage from '@/pages/LegalPage'
import LoginPage from '@/pages/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage'
import RegisterPage from '@/pages/RegisterPage'

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <ScrollToTop />
            <ScrollProgress />
            <Routes>
              <Route element={<PublicLayout />}>
                <Route index element={<HomePage />} />
                <Route path="how-it-works" element={<HowItWorksPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="legal" element={<LegalPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  )
}
