import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Bell,
  MessageSquare,
  Search,
  ChevronDown,
  Calendar,
  User,
  ShieldCheck,
  LogOut,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { NAV_SECTIONS, STUDENT_NAV } from './Sidebar';

export const TopHeader: React.FC = () => {
  const {
    currentRoute,
    setCurrentRoute,
    sidebarCollapsed,
    setSidebarCollapsed,
    setMobileMenuOpen,
    academicYear,
    setAcademicYear,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    setIsSearchModalOpen,
    currentUser,
    isAuthenticated,
    logout,
    institutionConfig,
  } = useApp();

  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [messagesDropdownOpen, setMessagesDropdownOpen] = useState(false);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);

  const userRole = currentUser?.role || 'teacher';
  const isStudent = userRole === 'student';
  const canManageUsers = ['admin', 'principal', 'superadmin'].includes(userRole);

  const roleLabels: Record<string, string> = {
    student: 'Student',
    admin: 'Administrator',
    principal: 'Principal',
    accountant: 'Accountant',
    teacher: 'Teacher',
    superadmin: 'Super Administrator',
    parent: 'Parent',
  };

  const roleLabel = roleLabels[userRole] || 'Staff';

  const ACADEMIC_YEARS = [
    { value: '2026-2027', label: '2026–2027', current: true },
    { value: '2027-2028', label: '2027–2028', current: false },
    { value: '2028-2029', label: '2028–2029', current: false },
  ] as const;

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const yearRef = useRef<HTMLDivElement>(null);

  const closeAllDropdowns = () => {
    setNotifDropdownOpen(false);
    setProfileDropdownOpen(false);
    setMessagesDropdownOpen(false);
    setYearDropdownOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileDropdownOpen(false);
      }
      if (messagesRef.current && !messagesRef.current.contains(target)) {
        setMessagesDropdownOpen(false);
      }
      if (yearRef.current && !yearRef.current.contains(target)) {
        setYearDropdownOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAllDropdowns();
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const visibleNotifications = notifications.filter((n) => {
    if (!currentUser) return false;
    return (
      n.targetUserId === currentUser.id ||
      n.targetRole === userRole ||
      (!isStudent && n.targetRole === 'staff')
    );
  });

  const unreadNotifCount = visibleNotifications.filter((n) => !n.read).length;

  const openNotification = (notification: (typeof notifications)[number]) => {
    markNotificationAsRead(notification.id);
    const route = notification.route;

    if (route) {
      const allowed = isStudent
        ? route.startsWith('student/') || route.startsWith('legal/')
        : !route.startsWith('student/') && !route.startsWith('superadmin/');

      if (allowed) {
        setCurrentRoute(route);
      }
    }

    setNotifDropdownOpen(false);
  };

  const getPageDetails = () => {
    if (currentRoute === 'legal/privacy') {
      return { section: 'Legal', title: 'Privacy Policy' };
    }
    if (currentRoute === 'legal/terms') {
      return { section: 'Legal', title: 'Terms & Conditions' };
    }
    if (currentRoute === 'dashboard') {
      return { section: 'Overview', title: 'Dashboard Overview' };
    }
    const studentPage = STUDENT_NAV.find((item) => item.route === currentRoute);
    if (studentPage) {
      return { section: 'Student portal', title: studentPage.label };
    }
    if (currentRoute.startsWith('superadmin/')) {
      const sub = currentRoute.replace('superadmin/', '');
      const map: Record<string, string> = {
        dashboard: 'App Developer Command Center',
        'master-access': 'Developer Omni-Access Hub',
        'users-roles': 'User & Staff Directory',
        'institution-setup': 'Institution Master Setup',
        permissions: 'Global Access Control',
        'database-manager': 'Local Database & Backups',
        'audit-logs': 'Security & Audit Trail',
        'system-health': 'System Health & Diagnostics',
      };
      return { section: 'Developer Console', title: map[sub] || 'Developer Console' };
    }
    for (const sec of NAV_SECTIONS) {
      if (sec.children) {
        const found = sec.children.find((c) => c.route === currentRoute);
        if (found) {
          return { section: sec.label, title: found.label };
        }
      }
    }
    return { section: 'Management', title: 'Class Management' };
  };

  const pageDetails = getPageDetails();
  const activeYearMeta = ACADEMIC_YEARS.find((y) => y.value === academicYear);

  const menuPanelClass =
    'cms-menu absolute right-0 z-50 mt-2 max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white/95 shadow-xl shadow-slate-900/10 backdrop-blur-xl dark:border-slate-700 dark:bg-slate-900/95 dark:shadow-black/40';

  return (
    <header className="cms-topbar sticky top-0 z-40 flex h-16 min-h-[4rem] w-full items-center justify-between gap-1.5 border-b border-slate-200/80 bg-white/90 px-2 backdrop-blur-xl transition-colors sm:h-[4.25rem] sm:min-h-[4.25rem] sm:gap-3 sm:px-4 lg:gap-4 lg:px-6 dark:border-slate-800 dark:bg-slate-950/90">
      {/* Left section: Sidebar toggles & breadcrumbs */}
      <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-3">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="shrink-0 touch-manipulation rounded-xl p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          id="mobile-sidebar-toggle"
          aria-label="Open Mobile Menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          className="hidden shrink-0 touch-manipulation rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 lg:flex dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          id="desktop-sidebar-toggle"
          title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          aria-label="Toggle Sidebar Collapse"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden h-7 w-px shrink-0 bg-slate-200 sm:block dark:bg-slate-800" />

        <div className="flex min-w-0 flex-col">
          <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-400 sm:text-[11px] sm:tracking-[0.12em] dark:text-slate-500">
            <span className="truncate">{institutionConfig.schoolName || 'Campus LMS'}</span>
            <span className="hidden shrink-0 text-slate-300 xl:inline dark:text-slate-600">/</span>
            <span className="hidden shrink-0 normal-case tracking-normal text-blue-600 xl:inline dark:text-blue-400">
              {pageDetails.section}
            </span>
          </div>
          <span className="hidden truncate font-[family-name:var(--font-display)] text-sm font-bold text-slate-800 xl:block dark:text-slate-100">
            {pageDetails.title}
          </span>
        </div>
      </div>

      {/* Right controls */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5 lg:gap-2.5">
        {/* Global Search Trigger */}
        {!isStudent && (
          <>
            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              className="group hidden w-40 touch-manipulation items-center gap-2 rounded-xl border border-slate-200/70 bg-slate-100/80 px-3 py-2 text-left text-slate-500 transition-all hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 md:flex lg:w-56 xl:w-72 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              id="global-search-trigger"
            >
              <Search className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-blue-600 dark:group-hover:text-blue-400" />
              <span className="truncate text-xs font-normal text-slate-500 dark:text-slate-400">
                Search students, fees...
              </span>
              <kbd className="ml-auto hidden shrink-0 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline-block dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              className="shrink-0 touch-manipulation rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:p-2 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              id="mobile-search-btn"
              aria-label="Search"
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}

        {/* Academic Year Dropdown */}
        {!isStudent && (
          <div className="relative shrink-0" ref={yearRef}>
            <button
              type="button"
              id="academic-year-select"
              aria-haspopup="listbox"
              aria-expanded={yearDropdownOpen}
              aria-label={`Academic year ${activeYearMeta?.label ?? academicYear}`}
              onClick={() => {
                const next = !yearDropdownOpen;
                closeAllDropdowns();
                setYearDropdownOpen(next);
              }}
              className="group flex touch-manipulation items-center gap-1 whitespace-nowrap rounded-xl border border-blue-200/80 bg-gradient-to-b from-blue-50 to-sky-50/80 p-1.5 text-xs font-semibold text-blue-800 shadow-sm shadow-blue-500/5 transition-all hover:border-blue-300 hover:shadow-md hover:shadow-blue-500/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:gap-1.5 sm:px-3 sm:py-2 dark:border-blue-800/70 dark:from-blue-950/70 dark:to-slate-900/80 dark:text-blue-200 dark:hover:border-blue-700"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 sm:h-6 sm:w-6 dark:bg-blue-400/15 dark:text-blue-300">
                <Calendar className="h-3.5 w-3.5" />
              </span>
              <span className="hidden tracking-tight md:inline">
                {activeYearMeta?.label ?? academicYear}
                {activeYearMeta?.current ? (
                  <span className="ml-1.5 rounded-md bg-blue-600/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-400/15 dark:text-blue-300">
                    Current
                  </span>
                ) : null}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 shrink-0 text-blue-500 transition-transform duration-200 dark:text-blue-400 ${yearDropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>

            {yearDropdownOpen && (
              <div
                role="listbox"
                aria-label="Academic year"
                className={`${menuPanelClass} w-[min(14rem,calc(100vw-1rem))] p-1.5`}
              >
                <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Academic session
                </p>
                {ACADEMIC_YEARS.map((year) => {
                  const selected = academicYear === year.value;
                  return (
                    <button
                      key={year.value}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        setAcademicYear(year.value);
                        setYearDropdownOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2.5 text-left text-xs font-semibold transition-colors ${selected
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/25'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                    >
                      <span className="flex items-center gap-2">
                        <Calendar
                          className={`h-3.5 w-3.5 ${selected ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                            }`}
                        />
                        {year.label}
                      </span>
                      {year.current ? (
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${selected
                              ? 'bg-white/20 text-white'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            }`}
                        >
                          Current
                        </span>
                      ) : selected ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-100" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Messages Dropdown */}
        {/* {!isStudent && (
          <div className="relative shrink-0" ref={messagesRef}>
            <button
              type="button"
              onClick={() => {
                const next = !messagesDropdownOpen;
                closeAllDropdowns();
                setMessagesDropdownOpen(next);
              }}
              className="relative touch-manipulation rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:p-2 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              id="messages-btn"
              aria-label="Messages"
            >
              <MessageSquare className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {messagesDropdownOpen && (
              <div className={`${menuPanelClass} w-[min(20rem,calc(100vw-1rem))] py-2`}>
                <div className="border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                  <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Direct Messages
                  </span>
                </div>
                <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Parent messaging is not available yet. Use student and parent records from the dashboard.
                </div>
                <div className="border-t border-slate-100 bg-slate-50/50 p-2 dark:border-slate-800 dark:bg-slate-800/40">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentRoute('dashboard');
                      setMessagesDropdownOpen(false);
                    }}
                    className="w-full py-1.5 text-center text-xs font-bold text-blue-600 hover:text-blue-700 dark:text-blue-400"
                  >
                    Go to Dashboard
                  </button>
                </div>
              </div>
            )}
          </div>
        )} */}

        {/* Notifications Dropdown */}
        <div className="relative shrink-0" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              const next = !notifDropdownOpen;
              closeAllDropdowns();
              setNotifDropdownOpen(next);
            }}
            className="relative touch-manipulation rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:p-2 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            id="notifications-btn"
            aria-label="Notifications"
            aria-expanded={notifDropdownOpen}
          >
            <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
            {unreadNotifCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white sm:right-1 sm:top-1 dark:ring-slate-900">
                {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
              </span>
            )}
          </button>

          {notifDropdownOpen && (
            <div
              className={`${menuPanelClass} fixed inset-x-2 top-16 z-50 flex max-h-[min(30rem,calc(100dvh-5rem))] w-auto flex-col overflow-hidden py-1.5 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:max-h-[min(28rem,calc(100dvh-6rem))] sm:w-96 sm:py-2`}
            >
              <div className="flex shrink-0 items-start justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5 sm:px-4 sm:py-3 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                      {isStudent ? 'My Notifications' : 'Staff Notifications'}
                    </span>
                    {unreadNotifCount > 0 && (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                        {unreadNotifCount} unread
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400 sm:text-[11px]">
                    {isStudent
                      ? 'Updates related to your studies and account'
                      : 'Institution and staff updates'}
                  </p>
                </div>

                {unreadNotifCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsAsRead}
                    className="shrink-0 cursor-pointer rounded-md px-1.5 py-1 text-[11px] font-semibold text-blue-600 transition-colors hover:bg-blue-50 sm:text-xs dark:text-blue-400 dark:hover:bg-blue-950/50"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto overscroll-contain dark:divide-slate-800">
                {visibleNotifications.length === 0 ? (
                  <div className="px-4 py-8 text-center sm:py-10">
                    <Bell className="mx-auto mb-2 h-7 w-7 text-slate-300 sm:h-8 sm:w-8" />
                    <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      You&apos;re all caught up!
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      New updates will appear here.
                    </p>
                  </div>
                ) : (
                  visibleNotifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => openNotification(n)}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-slate-50 sm:gap-3 sm:px-4 sm:py-3.5 dark:hover:bg-slate-800/60 ${!n.read ? 'bg-blue-50/40 dark:bg-blue-950/30' : ''
                        }`}
                    >
                      <div
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full sm:h-8 sm:w-8 ${n.type === 'fee'
                            ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300'
                            : n.type === 'admission'
                              ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300'
                              : n.type === 'exam'
                                ? 'bg-purple-100 text-purple-600 dark:bg-purple-950/70 dark:text-purple-300'
                                : 'bg-blue-100 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300'
                          }`}
                      >
                        <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`break-words text-xs leading-snug ${!n.read
                              ? 'font-bold text-slate-900 dark:text-white'
                              : 'font-medium text-slate-700 dark:text-slate-300'
                            }`}
                        >
                          {n.title}
                        </p>
                        {n.body && (
                          <p className="mt-1 break-words text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                            {n.body}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span className="truncate">{n.timestamp}</span>
                        </div>
                      </div>

                      {!n.read && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div
          className="relative shrink-0 border-l border-slate-200 pl-1 sm:pl-2 lg:pl-3 dark:border-slate-800"
          ref={profileRef}
        >
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                const next = !profileDropdownOpen;
                closeAllDropdowns();
                setProfileDropdownOpen(next);
              }}
              className="flex cursor-pointer touch-manipulation items-center gap-1 rounded-xl p-1 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 sm:gap-2.5 dark:hover:bg-slate-800"
              id="header-profile-dropdown-btn"
              aria-expanded={profileDropdownOpen}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-sm font-bold text-white shadow-xs ring-2 ring-blue-100 sm:h-9 sm:w-9 dark:ring-slate-700">
                {currentUser?.name?.[0]?.toUpperCase() || 'U'}
              </div>

              <div className="hidden max-w-[130px] flex-col lg:flex xl:max-w-[160px]">
                <span className="truncate text-xs font-bold leading-tight text-slate-800 dark:text-slate-100">
                  {currentUser?.name || 'User'}
                </span>
                <span className="truncate text-[11px] font-semibold leading-tight text-blue-600 dark:text-blue-400">
                  {roleLabel}
                </span>
              </div>

              <ChevronDown
                className={`hidden h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 sm:block ${profileDropdownOpen ? 'rotate-180' : ''
                  }`}
              />
            </button>
          )}

          {profileDropdownOpen && currentUser && (
            <div className={`${menuPanelClass} w-[min(16rem,calc(100vw-1rem))] py-2`}>
              <div className="border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-400">Signed in as</p>
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {currentUser.name}
                </p>
                <p className="truncate text-[11px] text-slate-500">{currentUser.email}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                  <span className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Active Session · {roleLabel}
                  </span>
                </div>
              </div>

              {isStudent ? (
                <div className="space-y-0.5 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentRoute('student/home');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
                    Student Dashboard
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentRoute('student/profile');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4 shrink-0 text-slate-500" />
                    My Profile
                  </button>
                </div>
              ) : (
                <div className="space-y-0.5 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentRoute('dashboard');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Calendar className="h-4 w-4 shrink-0 text-slate-500" />
                    Dashboard Overview
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentRoute('settings/profile');
                      setProfileDropdownOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <User className="h-4 w-4 shrink-0 text-slate-500" />
                    My Profile
                  </button>

                  {canManageUsers && (
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentRoute('settings/users-roles');
                        setProfileDropdownOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ShieldCheck className="h-4 w-4 shrink-0 text-slate-500" />
                      Users & Roles
                    </button>
                  )}
                </div>
              )}

              <div className="mt-1 border-t border-slate-100 p-1 dark:border-slate-800">
                <button
                  type="button"
                  onClick={async () => {
                    setProfileDropdownOpen(false);
                    await logout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                  id="header-logout-btn"
                >
                  <LogOut className="h-4 w-4 shrink-0 text-rose-500" />
                  Log Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};