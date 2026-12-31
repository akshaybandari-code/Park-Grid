import React from 'react';
import {
  BarChart3,
  CalendarClock,
  Car,
  CreditCard,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  QrCode,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { DashboardLayout } from './DashboardLayout';

const ADMIN_NAV = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard },
  { label: 'Parking Slots', to: '/admin/slots', icon: MapPin },
  { label: 'Bookings', to: '/admin/bookings', icon: CalendarClock },
  { label: 'Vehicles', to: '/admin/vehicles', icon: Car },
  { label: 'Users', to: '/admin/users', icon: Users },
  { label: 'Staff Management', to: '/admin/staff', icon: Shield },
  { label: 'Entry & Exit', to: '/staff/qr-scanner', icon: QrCode },
  { label: 'Walk-in Parking', to: '/staff/walk-in', icon: PlusCircle },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export function AdminShell({ pageTitle, children }) {
  return (
    <DashboardLayout roleLabel="Admin Console" navItems={ADMIN_NAV} pageTitle={pageTitle}>
      {children}
    </DashboardLayout>
  );
}
