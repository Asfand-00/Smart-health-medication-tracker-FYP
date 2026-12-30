/**
 * DASHBOARD LAYOUT — DashboardLayout.jsx
 * =========================================
 * Shared light pinkish & white wrapper for all 4 role dashboards.
 */

import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  FiActivity, FiUser, FiLogOut,
  FiMenu, FiX, FiBell, FiSettings
} from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import NotificationCenter from '../ui/NotificationCenter';

const ROLE_COLORS = {
  patient:   'bg-rose-50 text-rose-700 border-rose-200',
  caregiver: 'bg-pink-50 text-pink-700 border-pink-200',
  doctor:    'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
  admin:     'bg-red-50 text-red-700 border-red-200',
};

const DashboardLayout = ({ children, navItems = [], title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { unreadCount } = useNotifications();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const bottomNavItems = [
    { to: '/profile', icon: FiUser, label: 'My Profile' },
    { to: '/settings', icon: FiSettings, label: 'Settings' },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-rose-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center flex-shrink-0 shadow-sm">
          <FiActivity className="w-4 h-4 text-white" />
        </div>
        <div>
          <div className="text-ink font-bold text-sm leading-tight">MedTracker</div>
          <div className="text-rose-400 text-[11px] font-medium">Smart Health Platform</div>
        </div>
      </div>

      {/* User Info Card */}
      <div className="px-4 py-4 border-b border-rose-100">
        <div className="bg-blush-50 border border-rose-100 rounded-2xl p-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-sm">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div className="min-w-0">
            <div className="text-ink font-semibold text-sm truncate">
              {user?.firstName} {user?.lastName}
            </div>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border capitalize mt-0.5 ${ROLE_COLORS[user?.role] || ROLE_COLORS.patient}`}>
              {user?.role}
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <p className="text-rose-300 text-[10px] font-bold uppercase tracking-widest px-3.5 mb-2">
          Menu
        </p>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`nav-link ${isActive ? 'active' : ''}`}
            >
              {typeof Icon === 'string' ? (
                <span className="w-4 h-4 flex items-center justify-center flex-shrink-0 text-sm">{Icon}</span>
              ) : (
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-rose-600' : 'text-rose-400'}`} />
              )}
              <span className="truncate">{item.label}</span>
              {item.badge ? (
                <span className="ml-auto bg-rose-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}

        <div className="pt-4 border-t border-rose-100 mt-4">
          <p className="text-rose-300 text-[10px] font-bold uppercase tracking-widest px-3.5 mb-2">
            Account
          </p>
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-rose-600' : 'text-rose-400'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Logout Button */}
      <div className="p-3 border-t border-rose-100">
        <button
          onClick={handleLogout}
          className="nav-link w-full text-rose-600 hover:text-rose-700 hover:bg-rose-50 font-semibold"
        >
          <FiLogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 flex-shrink-0 bg-white/95 backdrop-blur-md border-r border-rose-100 shadow-[4px_0_24px_rgba(225,29,92,0.03)]">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-rose-950/25 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 bg-white border-r border-rose-100 flex flex-col z-10 shadow-2xl">
            <button onClick={() => setSidebarOpen(false)} className="absolute top-4 right-4 text-ink-muted hover:text-ink p-1">
              <FiX className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-rose-100 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-ink-soft hover:text-rose-600 p-1">
                <FiMenu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-lg font-bold text-ink">{title}</h1>
                <p className="text-ink-muted text-xs hidden sm:block">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setNotifOpen(true)}
                className="relative w-9 h-9 rounded-xl bg-blush-50 border border-rose-100 flex items-center justify-center text-rose-500 hover:bg-rose-100 transition-colors cursor-pointer"
                title="Notifications"
              >
                <FiBell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold rounded-full min-w-5 h-5 flex items-center justify-center px-1 border-2 border-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              <Link
                to="/profile"
                className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-400 flex items-center justify-center text-white font-bold text-sm shadow-sm"
              >
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 overflow-auto">
          <div className="max-w-7xl mx-auto animate-fade-in">
            {children}
          </div>
        </main>
      </div>

      <NotificationCenter isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
};

export default DashboardLayout;
