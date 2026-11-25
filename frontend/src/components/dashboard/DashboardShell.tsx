import { useState, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  User as UserIcon,
  ChevronRight,
} from 'lucide-react';
import { clearAuthSession } from '../../lib/api';
import { resetPortalStoreCache } from '../../lib/portalStore';

export interface NavItem {
  id: string;
  label: string;
  icon: any;
  count?: number;
}

export interface DashboardShellProps {
  roleTitle: string;
  portalSubtitle?: string;
  user: {
    name: string;
    initials: string;
    roleLabel: string;
    email?: string;
  };
  navItems: NavItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  searchPlaceholder?: string;
  notifications?: {
    id?: string;
    title: string;
    time: string;
    detail?: string;
    isRead?: boolean;
    type?: string;
    relatedType?: string;
  }[];
  unreadCount?: number;
  onMarkAllRead?: () => void;
  onNotificationClick?: (n: any) => void;
  toast?: {
    id?: string;
    title: string;
    message?: string;
    detail?: string;
    type?: string;
    relatedType?: string;
  } | null;
  onDismissToast?: () => void;
  headerTitle: string;
  headerSubtitle?: string;
  headerAction?: ReactNode;
  children: ReactNode;
}

export default function DashboardShell({
  roleTitle,
  portalSubtitle,
  user,
  navItems,
  activeTab,
  onTabChange,
  searchQuery = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  notifications = [],
  unreadCount,
  onMarkAllRead,
  onNotificationClick,
  toast,
  onDismissToast,
  headerTitle,
  headerSubtitle,
  headerAction,
  children,
}: DashboardShellProps) {
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = () => {
    clearAuthSession();
    resetPortalStoreCache();
    navigate('/login');
  };

  const renderNav = (onSelect?: () => void) => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-6">
        <Link
          to="/"
          className="flex items-center gap-3 px-2 no-underline text-white"
        >
          <img
            src="/logo.svg"
            alt="DevNixEdu"
            className="w-9 h-9 rounded-xl object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="text-sm font-extrabold tracking-tight leading-tight">
              DevNixEdu
            </div>
            <div className="text-[11px] text-[#0077F5] font-semibold truncate">
              {roleTitle}
            </div>
          </div>
        </Link>

        <div className="space-y-1">
          <div className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest px-3 mb-2">
            Main Menu
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  if (onSelect) onSelect();
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#0077F5] text-white shadow-md shadow-[#0077F5]/20 font-bold'
                    : 'text-gray-300 hover:bg-gray-800/70 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-800 text-gray-300'
                    }`}
                  >
                    {item.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-4 border-t border-gray-800 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onTabChange('profile');
            if (onSelect) onSelect();
          }}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#0077F5] text-white font-bold'
              : 'text-gray-300 hover:bg-gray-800/70 hover:text-white'
          }`}
        >
          <UserIcon className="w-4 h-4 shrink-0" />
          <span>Profile Settings</span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-gray-400 hover:bg-red-950/50 hover:text-red-300 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#12151C] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#12151C] text-white p-4 shrink-0 border-r border-gray-800 sticky top-0 h-screen">
        {renderNav()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#12151C] text-white p-4 h-full z-10">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 text-gray-400 hover:text-white"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            {renderNav(() => setMobileNavOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-gray-200 text-gray-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500 truncate">
              <span className="font-bold text-[#12151C]">{roleTitle}</span>
              {portalSubtitle ? (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate">{portalSubtitle}</span>
                </>
              ) : null}
            </div>
          </div>

          {onSearchChange ? (
            <div className="flex-1 max-w-md relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 bg-gray-50 text-xs focus:outline-none focus:bg-white focus:border-[#0077F5]"
              />
            </div>
          ) : null}

          <div className="flex items-center gap-3 shrink-0 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((p) => !p)}
              className="relative p-2 rounded-xl border border-gray-200 hover:border-[#0077F5] text-gray-600 transition"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {(unreadCount !== undefined ? unreadCount > 0 : notifications.length > 0) && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#0077F5] text-white text-[9px] font-bold flex items-center justify-center">
                  {unreadCount !== undefined ? unreadCount : notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl border border-gray-200 shadow-xl p-4 z-40 space-y-2 max-h-96 overflow-y-auto">
                <div className="text-xs font-bold text-[#12151C] pb-2 border-b border-gray-100 flex items-center justify-between gap-2">
                  <span>Notifications</span>
                  <div className="flex items-center gap-2">
                    {onMarkAllRead && notifications.length > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-[11px] font-semibold text-[#0077F5] hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-gray-400 hover:text-[#12151C]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-gray-500 py-2">No new notifications.</p>
                ) : (
                  notifications.map((n, i) => (
                    <button
                      type="button"
                      key={n.id || i}
                      onClick={() => {
                        if (onNotificationClick) onNotificationClick(n);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left text-xs py-2 border-b border-gray-50 last:border-0 hover:bg-gray-50 transition rounded-lg px-2 -mx-2 ${
                        n.isRead === false ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div className="font-semibold text-[#12151C] flex items-center justify-between gap-2">
                        <span>{n.title}</span>
                        {n.isRead === false && (
                          <span className="w-2 h-2 rounded-full bg-[#0077F5] shrink-0" />
                        )}
                      </div>
                      {n.detail ? (
                        <div className="text-[11px] text-gray-600 mt-0.5 leading-snug">
                          {n.detail}
                        </div>
                      ) : null}
                      <div className="text-[11px] text-gray-400 mt-0.5">{n.time}</div>
                    </button>
                  ))
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onTabChange('profile')}
              className="flex items-center gap-2.5 pl-3 border-l border-gray-200 text-left"
            >
              <div className="w-8 h-8 rounded-full bg-[#0077F5] text-white flex items-center justify-center text-xs font-bold shrink-0">
                {user.initials}
              </div>
              <div className="hidden md:block">
                <div className="text-xs font-bold text-[#12151C] leading-tight">
                  {user.name}
                </div>
                <div className="text-[11px] text-gray-500">{user.roleLabel}</div>
              </div>
            </button>
          </div>
        </header>

        {/* Page Header + Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-[#12151C]">
                {headerTitle}
              </h1>
              {headerSubtitle ? (
                <p className="text-xs text-gray-500 mt-1">{headerSubtitle}</p>
              ) : null}
            </div>
            {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
          </div>

          {children}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full bg-[#12151C] text-white rounded-2xl border border-gray-700 shadow-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-[#0077F5] text-white flex items-center justify-center shrink-0 mt-0.5">
            <Bell className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold leading-snug">{toast.title}</div>
            {(toast.message || toast.detail) && (
              <div className="text-[11px] text-gray-300 mt-0.5 leading-snug">
                {toast.message || toast.detail}
              </div>
            )}
            {onNotificationClick && (
              <button
                type="button"
                onClick={() => {
                  onNotificationClick(toast);
                  if (onDismissToast) onDismissToast();
                }}
                className="mt-2 text-[11px] font-bold text-[#0077F5] hover:underline"
              >
                Open Details →
              </button>
            )}
          </div>
          {onDismissToast && (
            <button
              type="button"
              onClick={onDismissToast}
              className="text-gray-400 hover:text-white shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
