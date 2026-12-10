import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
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
import { RenterLayout } from '@/features/rental/layout/RenterLayout'
import RenterHome from '@/features/rental/pages/RenterHome'
import SearchPage from '@/features/rental/pages/SearchPage'
import ResultsPage from '@/features/rental/pages/ResultsPage'
import CarDetailsPage from '@/features/rental/pages/CarDetailsPage'
import BookingSummaryPage from './features/rental/pages/BookingSummaryPage'
import InsurancePage from '@/features/rental/pages/InsurancePage'
import RenterDetailsPage from '@/features/rental/pages/RenterDetailsPage'
import ContractReviewPage from '@/features/rental/pages/ContractReviewPage'
import HandoverReportPage from '@/features/rental/pages/HandoverReportPage'
import ReturnReportPage from '@/features/rental/pages/ReturnReportPage'
import PaymentPage from '@/features/rental/pages/PaymentPage'

import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { ScrollToTop } from "@/components/layout/ScrollToTop";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/features/auth/AuthContext";
import { DisputeLayout } from "@/features/disputes/DisputeLayout";
import DisputesDashboard from "@/features/disputes/pages/DisputesDashboard";
import DisputesList from "@/features/disputes/pages/DisputesList";
import DisputeDetails from "@/features/disputes/pages/DisputeDetails";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import AboutPage from "@/pages/AboutPage";
import HomePage from "@/pages/HomePage";
import HowItWorksPage from "@/pages/HowItWorksPage";
import LegalPage from "@/pages/LegalPage";
import LoginPage from "@/pages/LoginPage";
import NotFoundPage from "@/pages/NotFoundPage";
import RegisterPage from "@/pages/RegisterPage";
import { OfficeRoutes } from "@/features/office/OfficeRoutes";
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
                <Route
                  index
                  element={
                    import.meta.env.DEV
                      ? <Navigate to="/renter" replace />
                      : <HomePage />
                  }
                />
                <Route path="how-it-works" element={<HowItWorksPage />} />
                <Route path="about" element={<AboutPage />} />
                <Route path="legal" element={<LegalPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />

              <Route path="renter" element={<RenterLayout />}>
                <Route index element={<RenterHome />} />
                <Route path="search" element={<SearchPage />} />
                <Route path="results" element={<ResultsPage />} />
                <Route path="cars/:carId" element={<CarDetailsPage />} />
                <Route path="booking/:carId" element={<BookingSummaryPage />} />
                <Route path="insurance/:carId" element={<InsurancePage />} />
                <Route path="tenant/:carId" element={<RenterDetailsPage />} />
                <Route path="contract/:carId" element={<ContractReviewPage />} />
                <Route path="handover/:carId" element={<HandoverReportPage />} />
                <Route path="return/:carId" element={<ReturnReportPage />}/>
                <Route path="payment/:carId" element={<PaymentPage />}/>
              </Route>
              <Route path="disputes" element={<DisputeLayout />}>
                <Route index element={<DisputesDashboard />} />
                <Route path="list" element={<DisputesList />} />
                <Route path=":disputeId" element={<DisputeDetails />} />
              </Route>
              <Route path="office/*" element={<OfficeRoutes />} />
            </Routes>
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  );
}
