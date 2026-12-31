import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { DbStatusBanner } from '../components/ui/DbStatusBanner';

export function PublicLayout({ children }) {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'staff'
      ? '/staff'
      : '/user';

  const navItems = [
    { label: 'Features', to: '/features' },
    { label: 'Find Parking', to: '/parking' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <DbStatusBanner />

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            ParkGrid
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white ${
                    active ? 'text-blue-600 dark:text-blue-400 underline underline-offset-4' : ''
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? dashboardPath : '/login'}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              {user ? 'Open Dashboard' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
              ParkGrid Smart Parking Management
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Real-time slot occupancy, QR and manual gate verification, and walk-in operations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 dark:text-slate-400">
            <Link to="/features" className="hover:text-slate-900 dark:hover:text-white">
              Features
            </Link>
            <Link to="/parking" className="hover:text-slate-900 dark:hover:text-white">
              Live Slots
            </Link>
            <Link to="/about" className="hover:text-slate-900 dark:hover:text-white">
              About
            </Link>
            <Link to="/contact" className="hover:text-slate-900 dark:hover:text-white">
              Contact
            </Link>
            <Link to="/register" className="hover:text-slate-900 dark:hover:text-white">
              Create Account
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle light or dark theme"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5" /> Light
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" /> Dark
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
