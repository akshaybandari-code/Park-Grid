import React from 'react';
import {
  Car,
  ClipboardList,
  LogOut,
  PlusCircle,
  QrCode,
  Search,
  LayoutDashboard,
} from 'lucide-react';
import { DashboardLayout } from './DashboardLayout';

const STAFF_NAV = [
  { label: 'Overview', to: '/staff', icon: LayoutDashboard },
  { label: 'QR Scanner', to: '/staff/qr-scanner', icon: QrCode },
  { label: 'Manual Verification', to: '/staff/manual-verification', icon: Search },
  { label: 'Walk-in Parking', to: '/staff/walk-in', icon: PlusCircle },
  { label: 'Active Vehicles', to: '/staff/active-vehicles', icon: Car },
  { label: 'Exit Management', to: '/staff/exit-management', icon: LogOut },
  { label: 'Activity History', to: '/staff/history', icon: ClipboardList },
];

export function StaffShell({ pageTitle, children }) {
  return (
    <DashboardLayout roleLabel="Staff Console" navItems={STAFF_NAV} pageTitle={pageTitle}>
      {children}
    </DashboardLayout>
  );
}
