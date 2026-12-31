/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Public & Auth Pages
import { LandingPage } from './pages/public/LandingPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// User Pages
import { UserOverviewPage } from './pages/user/UserOverviewPage';
import { FindParkingPage } from './pages/user/FindParkingPage';
import { MyVehiclesPage } from './pages/user/MyVehiclesPage';
import { MyBookingsPage } from './pages/user/MyBookingsPage';
import { QrTicketPage } from './pages/user/QrTicketPage';
import { ParkingHistoryPaymentsPage } from './pages/user/ParkingHistoryPaymentsPage';
import { NotificationsPage } from './pages/user/NotificationsPage';
import { ProfileSettingsPage } from './pages/user/ProfileSettingsPage';

// Staff Pages
import { StaffOverviewPage } from './pages/staff/StaffOverviewPage';
import { QrScannerPage } from './pages/staff/QrScannerPage';
import { ManualVerificationPage } from './pages/staff/ManualVerificationPage';
import { WalkInParkingPage } from './pages/staff/WalkInParkingPage';
import { ActiveVehiclesPage } from './pages/staff/ActiveVehiclesPage';
import { StaffHistoryPage } from './pages/staff/StaffHistoryPage';

// Admin Pages
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { SlotManagementPage } from './pages/admin/SlotManagementPage';
import { BookingManagementPage } from './pages/admin/BookingManagementPage';
import { VehiclesDirectoryPage } from './pages/admin/VehiclesDirectoryPage';
import { UserManagementPage } from './pages/admin/UserManagementPage';
import { StaffManagementPage } from './pages/admin/StaffManagementPage';
import { PaymentManagementPage } from './pages/admin/PaymentManagementPage';
import { ReportsPage } from './pages/admin/ReportsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500 dark:bg-slate-950 dark:text-slate-400">
        Loading workspace...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const home =
      user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/user';
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/features" element={<FeaturesPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/parking" element={<FindParkingPage publicMode />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* User Portal */}
      <Route
        path="/user"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <UserOverviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/find-parking"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <FindParkingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/vehicles"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <MyVehiclesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/bookings"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <MyBookingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/bookings/:id/ticket"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <QrTicketPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/payments"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <ParkingHistoryPaymentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/notifications"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <NotificationsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user/settings"
        element={
          <ProtectedRoute allowedRoles={['user', 'staff', 'admin']}>
            <ProfileSettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Staff Console */}
      <Route
        path="/staff"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <StaffOverviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/qr-scanner"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <QrScannerPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/manual-verification"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <ManualVerificationPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/walk-in"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <WalkInParkingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/active-vehicles"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <ActiveVehiclesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/exit-management"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <ActiveVehiclesPage exitFocus />
          </ProtectedRoute>
        }
      />
      <Route
        path="/staff/history"
        element={
          <ProtectedRoute allowedRoles={['staff', 'admin']}>
            <StaffHistoryPage />
          </ProtectedRoute>
        }
      />

      {/* Admin Console */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminOverviewPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/slots"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SlotManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/bookings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <BookingManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/vehicles"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <VehiclesDirectoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <UserManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/staff"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <StaffManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <PaymentManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSettingsPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <AppRoutes />
            <Toaster position="top-right" richColors closeButton />
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
