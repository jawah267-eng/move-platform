import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ScrollProgress } from '@/components/motion/ScrollProgress'
import { ScrollToTop } from '@/components/layout/ScrollToTop'
import { PublicLayout } from '@/components/layout/PublicLayout'
import { ToastProvider } from '@/components/ui/Toast'
import { AuthProvider } from '@/features/auth/AuthContext'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { RoleGuard } from '@/features/auth/RoleGuard'
import { RoleHome } from '@/features/auth/RoleHome'
import { DisputeLayout } from '@/features/disputes/DisputeLayout'
import DisputesDashboard from '@/features/disputes/pages/DisputesDashboard'
import DisputesList from '@/features/disputes/pages/DisputesList'
import DisputeDetails from '@/features/disputes/pages/DisputeDetails'
import { OfficeRoutes } from '@/features/office/OfficeRoutes'
import { PlatformProvider } from '@/features/platform/PlatformContext'
import { ScenarioProvider } from '@/features/scenario/ScenarioContext'
import CustomerScenarioPage from '@/features/scenario/pages/CustomerScenarioPage'
import DisputeScenarioPage from '@/features/scenario/pages/DisputeScenarioPage'
import PublicCarsPage from '@/features/platform/pages/CarsPage'
import PublicCarDetailsPage from '@/features/platform/pages/PublicCarDetailsPage'
import RentalStartPage from '@/features/platform/pages/RentalStartPage'
import MyContractsPage from '@/features/platform/pages/MyContractsPage'
import ContractPage from '@/features/platform/pages/ContractPage'
import VerificationPage from '@/features/platform/pages/VerificationPage'
import AdminContractsPage from '@/features/platform/pages/AdminContractsPage'
import AdminVerificationsPage from '@/features/platform/pages/AdminVerificationsPage'
import { LanguageProvider } from '@/i18n/LanguageProvider'
import AboutPage from '@/pages/AboutPage'
import HowItWorksPage from '@/pages/HowItWorksPage'
import LegalPage from '@/pages/LegalPage'
import LoginPage from '@/pages/LoginPage'
import NotFoundPage from '@/pages/NotFoundPage'
import RegisterPage from '@/pages/RegisterPage'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import UsersPage from '@/pages/admin/UsersPage'
import OfficesPage from '@/pages/admin/OfficesPage'
import CarsPage from '@/pages/admin/CarsPage'
import BookingsPage from '@/pages/admin/BookingsPage'
import DisputesPage from '@/pages/admin/DisputesPage'
import AdminInsurancePage from '@/pages/admin/InsurancePage'
import SettingsPage from '@/pages/admin/SettingsPage'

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
export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AuthProvider>
          <PlatformProvider>
            <ScenarioProvider>
            <ToastProvider>
            <ScrollToTop />
            <ScrollProgress />

            <Routes>
                 {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <RoleGuard role="admin">
                    <AdminLayout />
                  </RoleGuard>
                }
              >
                <Route index element={<Dashboard />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="offices" element={<OfficesPage />} />
                <Route path="cars" element={<CarsPage />} />
                <Route path="bookings" element={<BookingsPage />} />
                <Route path="disputes" element={<DisputesPage />} />
                <Route path="insurance" element={<AdminInsurancePage />} />
                <Route path="contracts" element={<AdminContractsPage />} />
                <Route path="verifications" element={<AdminVerificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
              <Route element={<PublicLayout />}>
                <Route index element={<RoleHome />} />
                <Route path="cars" element={<PublicCarsPage />} />
                <Route path="cars/:carId" element={<PublicCarDetailsPage />} />
                <Route
                  path="rent/:carId"
                  element={
                    <RequireAuth>
                      <RentalStartPage />
                    </RequireAuth>
                  }
                />
                <Route path="account">
                  <Route index element={<Navigate to="/account/contracts" replace />} />
                  <Route
                    path="contracts"
                    element={
                      <RequireAuth>
                        <MyContractsPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="contracts/:contractId"
                    element={
                      <RequireAuth>
                        <ContractPage />
                      </RequireAuth>
                    }
                  />
                  <Route
                    path="verification"
                    element={
                      <RequireAuth>
                        <VerificationPage />
                      </RequireAuth>
                    }
                  />
                </Route>
                <Route path="how-it-works" element={<HowItWorksPage />} />
                <Route
                  path="scenario/customer"
                  element={
                    <RequireAuth>
                      <CustomerScenarioPage />
                    </RequireAuth>
                  }
                />
                <Route path="about" element={<AboutPage />} />
                <Route path="legal" element={<LegalPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />

              <Route
                path="renter"
                element={
                  <RoleGuard role="renter">
                    <RenterLayout />
                  </RoleGuard>
                }
              >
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
              <Route
                path="disputes"
                element={
                  <RoleGuard role="dispute">
                    <DisputeLayout />
                  </RoleGuard>
                }
              >
                <Route index element={<DisputesDashboard />} />
                <Route path="scenario" element={<DisputeScenarioPage />} />
                <Route path="list" element={<DisputesList />} />
                <Route path=":disputeId" element={<DisputeDetails />} />
              </Route>
              <Route
                path="office/*"
                element={
                  <RoleGuard role="office">
                    <OfficeRoutes />
                  </RoleGuard>
                }
              />
            </Routes>
          </ToastProvider>
            </ScenarioProvider>
          </PlatformProvider>
        </AuthProvider>
      </BrowserRouter>
    </LanguageProvider>
  );
}
