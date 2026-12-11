import { Navigate, Route, Routes } from 'react-router-dom'
import { OfficeLayout } from '@/features/office/OfficeLayout'
import OfficeDashboard from '@/features/office/pages/OfficeDashboard'
import OfficeCars from '@/features/office/pages/OfficeCars'
import OfficeCarDetails from '@/features/office/pages/OfficeCarDetails'
import OfficeBranches from '@/features/office/pages/OfficeBranches'
import OfficeRequests from '@/features/office/pages/OfficeRequests'
import OfficeBookingDetails from '@/features/office/pages/OfficeBookingDetails'
import OfficeHandover from '@/features/office/pages/OfficeHandover'
import OfficeReturn from '@/features/office/pages/OfficeReturn'
import OfficeContract from '@/features/office/pages/OfficeContract'
import OfficeContractsPage from '@/features/platform/pages/OfficeContractsPage'
import OfficeScenarioPage from '@/features/scenario/pages/OfficeScenarioPage'
import OfficeVerificationPage from '@/features/office/pages/OfficeVerificationPage'

export function OfficeRoutes() {
  return (
    <Routes>
      <Route element={<OfficeLayout />}>
        <Route index element={<OfficeDashboard />} />
        <Route path="cars" element={<OfficeCars />} />
        <Route path="cars/:carId" element={<OfficeCarDetails />} />
        <Route path="branches" element={<OfficeBranches />} />
        <Route path="requests" element={<OfficeRequests />} />
        <Route path="contracts" element={<OfficeContractsPage />} />
        <Route path="verification" element={<OfficeVerificationPage />} />
        <Route path="scenario" element={<OfficeScenarioPage />} />
        <Route path="bookings/:bookingId" element={<OfficeBookingDetails />} />
        <Route path="bookings/:bookingId/handover" element={<OfficeHandover />} />
        <Route path="bookings/:bookingId/return" element={<OfficeReturn />} />
        <Route path="bookings/:bookingId/contract" element={<OfficeContract />} />
        <Route path="*" element={<Navigate to="/office" replace />} />
      </Route>
    </Routes>
  )
}
