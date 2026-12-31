import React from 'react';
import {
  Bell,
  CalendarClock,
  Car,
  CreditCard,
  LayoutDashboard,
  MapPin,
  Settings,
} from 'lucide-react';
import { DashboardLayout } from './DashboardLayout';

const USER_NAV = [
  { label: 'Overview', to: '/user', icon: LayoutDashboard },
  { label: 'Find Parking', to: '/user/find-parking', icon: MapPin },
  { label: 'My Bookings', to: '/user/bookings', icon: CalendarClock },
  { label: 'My Vehicles', to: '/user/vehicles', icon: Car },
  { label: 'History & Payments', to: '/user/payments', icon: CreditCard },
  { label: 'Notifications', to: '/user/notifications', icon: Bell },
  { label: 'Profile & Settings', to: '/user/settings', icon: Settings },
];

export function UserShell({ pageTitle, children }) {
  return (
    <DashboardLayout roleLabel="Driver Portal" navItems={USER_NAV} pageTitle={pageTitle}>
      {children}
    </DashboardLayout>
  );
}
