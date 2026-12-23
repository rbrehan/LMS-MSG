import React, { useState, useEffect, useMemo } from 'react';
import {
  Users, GraduationCap, School, CreditCard, AlertCircle, CalendarCheck, TrendingUp, TrendingDown, UserPlus,
  Receipt, ClipboardCheck, Bell, Clock, ArrowUpRight,
  CheckCircle2, BookOpen, Layers, Printer, ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell
} from 'recharts';
import { useApp } from '../context/AppContext';
import { useStaffStatistics } from '../hooks/useStaffStatistics';
import { backendClient } from '../api/backendClient';
import { LOCAL_ONLY } from '../config/localMode';
import type { DashboardSummary } from '../types/api';
import type { ClassPeriod } from '../types';
import {
  STUDENT_STRENGTH_DATA,
  ATTENDANCE_TODAY_DATA,
} from '../data/mockData';
import { FeeCollectionModal } from '../components/modals/FeeCollectionModal';
import { ReceiptModal } from '../components/modals/ReceiptModal';
import { AddStudentModal } from '../components/modals/AddStudentModal';
import { Button, Card } from '../components/ui';

export const Dashboard: React.FC = () => {
  const {
    stats, pendingFees, notifications, activities, classes, students, batches, recentReceipts, academicYear, isAuthenticated, timetable, timetablePeriodConfigs,
    setCurrentRoute,
    setSelectedStudentId,
    showToast
  } = useApp();

  const [dashboardSummary, setDashboardSummary] = useState<DashboardSummary | null>(null);
  const [feeSummary, setFeeSummary] = useState<any>(null);

  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [addStudentOpen, setAddStudentOpen] = useState(false);

  // Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);

  // Tab filters
  const [activeFeeTab, setActiveFeeTab] = useState<'defaulters' | 'recentReceipts'>('defaulters');
  const [selectedWing, setSelectedWing] = useState<'All' | 'Primary' | 'Middle' | 'Senior'>('All');
  const [periodFilter, setPeriodFilter] = useState<'All' | 'Active' | 'Upcoming'>('All');

  const {
    staffStats,
    loading: staffLoading,
  } = useStaffStatistics();

  useEffect(() => {
    if (!isAuthenticated || LOCAL_ONLY) return;

    let cancelled = false;

    backendClient.getFeeOverview()
      .then(result => {
        if (!cancelled) setFeeSummary(result.data.summary);
      })
      .catch(error => {
        console.error("Dashboard fee summary:", error);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || LOCAL_ONLY) return;
    let cancelled = false;
    void backendClient
      .getDashboardSummary()
      .then((summary) => {
        if (!cancelled) setDashboardSummary(summary);
      })
      .catch(() => {
        if (!cancelled) setDashboardSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const totalStudents = dashboardSummary?.students ?? stats.totalStudents;
  const totalBatches = dashboardSummary?.batches ?? batches.length;
  const totalTeachers = staffLoading
    ? (dashboardSummary?.teachers ?? 0)
    : staffStats.teacher;

  const feeCollected =
    feeSummary?.totalCollected ?? stats.totalFeeCollection;

  const feePending =
    feeSummary?.totalPending ?? stats.pendingFees;

  const feePercentage =
    feeSummary?.collectionPercentage ?? stats.collectionPercentage;

  const defaultFeeStudent = useMemo(() => {
    const first = students[0];
    if (!first) return { name: '', amount: 0 };
    return {
      name: first.name,
      amount: Math.max(0, (first.totalFee || 0) - (first.paidFee || 0)),
    };
  }, [students]);

  const feeCollectionChartData = useMemo(() => {
    if (recentReceipts.length === 0) return [];
    const byDate = new Map<string, number>();
    for (const receipt of recentReceipts) {
      const key = receipt.date?.slice(0, 10) || 'Other';
      byDate.set(key, (byDate.get(key) || 0) + receipt.amount);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date, amount }));
  }, [recentReceipts]);

  const recentFeeTransactions = useMemo(
    () =>
      recentReceipts.slice(0, 10).map((r) => ({
        id: r.id,
        receiptNo: r.receiptNo,
        studentName: r.studentName,
        className: r.className,
        amount: r.amount,
        paymentMode: r.mode,
      })),
    [recentReceipts],
  );

  const [selectedStudentForFee, setSelectedStudentForFee] = useState<{ name: string; amount: number }>(
    defaultFeeStudent,
  );

  const handleOpenFeeModal = (studentName?: string, dueAmount?: number) => {
    setSelectedStudentForFee({
      name: studentName || defaultFeeStudent.name,
      amount: dueAmount ?? defaultFeeStudent.amount,
    });
    setFeeModalOpen(true);
  };

  const handleOpenReceipt = (txn: any) => {
    setSelectedReceipt(txn);
    setReceiptModalOpen(true);
  };

  const handleSendReminder = (_studentName: string, _contact: string) => {
    showToast(
      'Not configured',
      'SMS/WhatsApp reminders are not enabled yet.',
      'warning'
    );
  };

  // Filter classes by Wing
  const filteredClasses = classes.filter(c => {
    if (selectedWing === 'All') return true;
    if (selectedWing === 'Primary') return ['Pre-Primary', 'Primary'].includes(c.grade);
    if (selectedWing === 'Middle') return c.grade === 'Middle';
    if (selectedWing === 'Senior') return ['Secondary', 'Senior Secondary'].includes(c.grade);
    return true;
  });

  const todaysPeriods = useMemo<ClassPeriod[]>(() => {
    const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());
    const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();
    const toMinutes = (time?: string) => {
      if (!time) return null;
      const [hours, minutes] = time.split(':').map(Number);
      return hours !== undefined &&
        minutes !== undefined &&
        Number.isFinite(hours) &&
        Number.isFinite(minutes)
        ? hours * 60 + minutes
        : null;
    };

    return timetable
      .filter((entry) => entry.day.toLowerCase() === weekday.toLowerCase())
      .sort((a, b) => a.periodIndex - b.periodIndex || a.className.localeCompare(b.className))
      .map((entry) => {
        const classRecord = classes.find((item) => item.name === entry.className);
        const config = timetablePeriodConfigs.find(
          (item) => item.className === entry.className || item.classId === classRecord?.id,
        );
        const slot = config?.periods[entry.periodIndex];
        const start = toMinutes(slot?.startTime);
        const end = toMinutes(slot?.endTime);
        const status: ClassPeriod['status'] =
          start !== null && end !== null && nowMinutes >= start && nowMinutes < end ? 'Ongoing' : 'Upcoming';
        return {
          id: entry.id,
          periodNo: entry.periodIndex + 1,
          timeSlot: slot ? `${slot.startTime} - ${slot.endTime}` : 'Time not configured',
          subject: entry.subject,
          className: entry.className,
          section: classRecord?.sections[0] || '',
          roomNo: classRecord?.roomNo || 'Room not set',
          teacherName: classRecord?.classTeacher || 'Teacher not assigned',
          status,
          color: 'blue',
        };
      });
  }, [classes, timetable, timetablePeriodConfigs]);

  const filteredPeriods = todaysPeriods.filter(p => {
    if (periodFilter === 'All') return true;
    if (periodFilter === 'Active') return p.status === 'Ongoing';
    if (periodFilter === 'Upcoming') return p.status === 'Upcoming';
    return true;
  });

  // KPI Stat Cards
  const statCards = [
    {
      id: 'stat-students',
      label: 'Total Students',
      value: totalStudents.toLocaleString('en-IN'),
      icon: GraduationCap,
      bgColor: 'bg-blue-50',
      iconColor: 'text-blue-600',
      growth: totalStudents > 0 ? `${totalStudents} Enrolled` : '0 Enrolled',
      isPositive: true,
      subText: totalStudents > 0 ? `${totalStudents} Active Students` : 'Ready for admissions',
      route: 'students/student-list'
    },
    {
      id: 'stat-classes',
      label: 'Classes & Batches',
      value: `${totalBatches || stats.totalClasses} Active`,
      icon: School,
      bgColor: 'bg-indigo-50',
      iconColor: 'text-indigo-600',
      growth: `${classes.length} Classes · ${totalBatches} Batches`,
      isPositive: true,
      subText: `${classes.length} active classroom divisions`,
      route: 'classes/class-list'
    },
    {
      id: 'stat-attendance',
      label: "Today's Attendance",
      value: `${stats.todayAttendanceRate}%`,
      icon: CalendarCheck,
      bgColor: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      growth: totalStudents > 0 ? `${stats.todayAttendanceRate}% Avg` : '0%',
      isPositive: true,
      subText: totalStudents > 0 ? `${stats.todayAttendanceRate}% attendance rate` : 'No logs recorded today',
      route: 'attendance/daily-attendance'
    },
    {
      id: 'stat-collection',
      label: 'Fee Realization',
      value: `₹${(feeCollected / 100000).toFixed(2)}L`,
      icon: CreditCard,
      bgColor: 'bg-teal-50',
      iconColor: 'text-teal-600',
      growth: `${feePercentage}% Realized`,
      isPositive: true,
      subText: `₹${feeCollected.toLocaleString('en-IN')} total collected`,
      route: 'fees/fee-collection'
    },
    {
      id: 'stat-pending',
      label: 'Outstanding Dues',
      value: `₹${(feePending / 100000).toFixed(2)}L`,
      icon: AlertCircle,
      bgColor: 'bg-rose-50',
      iconColor: 'text-rose-600',
      growth: `${pendingFees.length} Defaulters`,
      isPositive: pendingFees.length === 0,
      subText: pendingFees.length > 0 ? 'Requires follow-up' : 'All student dues clear',
      route: 'fees/pending-fees'
    },
    {
      id: 'stat-faculty',
      label: 'Faculty on Duty',
      value: staffLoading ? '...' : `${totalTeachers} Staff`,
      icon: Users,
      bgColor: 'bg-purple-50',
      iconColor: 'text-purple-600',
      growth: staffLoading ? '...' : `${staffStats.total} Total Staff`,
      isPositive: true,
      subText: staffLoading
        ? 'Loading staff roster...'
        : `Admin ${staffStats.admin} · Principal ${staffStats.principal} · Accountant ${staffStats.accountant}`,
      route: 'classes/teacher-assignment'
    }
  ];

  // Quick action shortcuts
  const quickActions = [
    { label: 'Add Student', icon: UserPlus, action: () => setAddStudentOpen(true), color: 'from-blue-600 to-indigo-600' },
    { label: 'Collect Fee (POS)', icon: Receipt, action: () => handleOpenFeeModal(), color: 'from-emerald-600 to-teal-700' },
    { label: 'Mark Attendance', icon: ClipboardCheck, route: 'attendance/daily-attendance', color: 'from-indigo-600 to-blue-700' },
    { label: 'Class Timetable', icon: BookOpen, route: 'classes/timetable', color: 'from-purple-600 to-indigo-600' },
    { label: 'Class Hierarchy', icon: Layers, route: 'classes/class-list', color: 'from-slate-700 to-slate-900' },
  ];

  return (
    <div className="min-w-0 space-y-5 pb-4 sm:space-y-6">
      {/* Dashboard Hero */}
      <div className="relative min-w-0 overflow-hidden rounded-[1.5rem] border border-slate-800 bg-[linear-gradient(135deg,#0b1220_0%,#0f172a_45%,#123a6b_100%)] p-5 text-white shadow-[0_20px_50px_rgba(15,23,42,0.25)] sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(56,189,248,0.18),transparent_35%),radial-gradient(circle_at_10%_90%,rgba(37,99,235,0.16),transparent_40%)]" />
        <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl min-w-0 space-y-3">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-sky-200">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-400" />
              <span className="truncate">Live Campus • Academic Session {academicYear}</span>
            </div>
            <h1 className="break-words text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
              Campus Command Center
            </h1>
            <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
              Track {totalStudents} students, {stats.totalClasses} classes, fee collections, and attendance from one clean workspace.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:w-auto lg:shrink-0">
            <Button
              className="w-full justify-center sm:w-auto"
              leftIcon={<UserPlus className="h-4 w-4" />}
              onClick={() => setAddStudentOpen(true)}
            >
              New Admission
            </Button>
            <Button
              variant="success"
              className="w-full justify-center sm:w-auto"
              leftIcon={<Receipt className="h-4 w-4" />}
              onClick={() => handleOpenFeeModal()}
            >
              Collect Fee
            </Button>
            <Button
              variant="secondary"
              className="w-full justify-center !border-white/20 !bg-white/10 !text-white hover:!bg-white/15 sm:w-auto"
              leftIcon={<ClipboardCheck className="h-4 w-4" />}
              onClick={() => setCurrentRoute('attendance/daily-attendance')}
            >
              Mark Attendance
            </Button>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <Card
              key={card.id}
              hover
              padding="sm"
              onClick={() => setCurrentRoute(card.route)}
              id={card.id}
              className="min-w-0 !p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.bgColor} dark:bg-opacity-20`}>
                  <Icon className={`h-5 w-5 ${card.iconColor}`} />
                </div>
                <div className={`flex min-w-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  card.isPositive
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                }`}>
                  {card.isPositive ? (
                    <TrendingUp className="h-3 w-3 shrink-0" />
                  ) : (
                    <TrendingDown className="h-3 w-3 shrink-0" />
                  )}
                  <span className="truncate">{card.growth}</span>
                </div>
              </div>

              <div className="min-w-0 space-y-0.5">
                <p className="truncate text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {card.value}
                </p>
                <p className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {card.label}
                </p>
                <p className="truncate text-[10px] font-medium text-slate-400">
                  {card.subText}
                </p>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Quick Action Bento Toolbar */}
      <Card className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="cms-section-title">Quick Access</h2>
            <p className="cms-section-sub">Daily shortcuts for admissions, fees, attendance, and academics</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {quickActions.map((action, idx) => {
            const Icon = action.icon;
            return (
              <button
                key={idx}
                type="button"
                id={`quick-action-${action.label.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                onClick={() => {
                  if (action.action) {
                    action.action();
                  } else if (action.route) {
                    setCurrentRoute(action.route);
                  }
                }}
                className="group flex min-h-[104px] min-w-0 cursor-pointer flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3.5 text-center transition-all hover:border-blue-400 hover:bg-blue-50/60 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-blue-500 dark:hover:bg-blue-950/20"
              >
                <div className={`mb-2.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${action.color} text-white shadow-sm transition-transform group-hover:scale-110`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="break-words text-xs font-bold leading-tight text-slate-700 transition-colors group-hover:text-blue-600 dark:text-slate-200 dark:group-hover:text-blue-400">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Live Class Schedule */}
      <Card className="min-w-0">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <BookOpen className="h-5 w-5 shrink-0 text-blue-600" />
              <h2 className="cms-section-title">Today&apos;s Class Schedule</h2>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                Live Periods
              </span>
            </div>
            <p className="cms-section-sub">Classroom sessions, faculty, and period timetable</p>
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-2">
            <div className="flex items-center overflow-x-auto rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {(['All', 'Active', 'Upcoming'] as const).map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPeriodFilter(tab)}
                  className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1 transition-all ${
                    periodFilter === tab
                      ? 'bg-white font-bold text-blue-600 shadow-xs dark:bg-slate-900'
                      : 'hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCurrentRoute('classes/timetable')}
              className="flex shrink-0 cursor-pointer items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
            >
              <span>Full Timetable</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Period Cards Grid */}
        {filteredPeriods.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              No active class periods scheduled at this time.
            </p>
            <button
              type="button"
              onClick={() => setCurrentRoute('classes/timetable')}
              className="mt-2 cursor-pointer text-xs font-bold text-blue-600 hover:text-blue-700"
            >
              Configure Master Timetable →
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {filteredPeriods.map(p => (
              <div
                key={p.id}
                className={`flex min-w-0 flex-col justify-between rounded-2xl border p-4 transition-all ${
                  p.status === 'Ongoing'
                    ? 'border-blue-300 bg-blue-50/70 shadow-md ring-2 ring-blue-500/20'
                    : p.status === 'Completed'
                      ? 'border-slate-200 bg-slate-50 opacity-80'
                      : 'border-slate-200 bg-white shadow-xs hover:border-blue-300'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-700">
                      Period {p.periodNo}
                    </span>
                    <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      p.status === 'Ongoing'
                        ? 'bg-blue-600 text-white'
                        : p.status === 'Completed'
                          ? 'bg-slate-200 text-slate-600'
                          : 'bg-amber-100 text-amber-700'
                    }`}>
                      {p.status === 'Ongoing' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />}
                      {p.status}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-slate-900">{p.subject}</h3>
                    <p className="truncate text-xs font-bold text-blue-600">
                      {p.className} {p.section ? `- ${p.section}` : ''}
                    </p>
                  </div>
                </div>

                <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    {p.teacherAvatar && (
                      <img src={p.teacherAvatar} alt={p.teacherName} className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-slate-200" />
                    )}
                    <span className="truncate text-[11px] font-semibold text-slate-700">{p.teacherName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-medium text-slate-400">
                    <span className="truncate">{p.roomNo}</span>
                    <span className="shrink-0 whitespace-nowrap">{p.timeSlot}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Main Charts & Analytics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Large Area Chart: Fee Collection Overview */}
        <Card className="min-w-0 lg:col-span-2">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="cms-section-title">Fee Revenue Trend</h2>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                  Live Inflow
                </span>
              </div>
              <p className="cms-section-sub">Gross collections and remitter cadence</p>
            </div>
            <button
              type="button"
              onClick={() => setCurrentRoute('fees/fee-collection')}
              className="flex shrink-0 cursor-pointer items-center gap-1 self-start text-xs font-bold text-blue-600 hover:text-blue-700 sm:self-auto"
            >
              <span>Open Collection POS</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="h-60 w-full min-w-0 sm:h-72">
            {feeCollectionChartData.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-center dark:border-slate-800 dark:bg-slate-950/40">
                <CreditCard className="mb-1 h-8 w-8 text-slate-300" />
                <span className="text-xs font-semibold text-slate-500">No fee collections recorded yet</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={feeCollectionChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="feeGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                  <XAxis dataKey="date" tickLine={false} stroke="#94A3B8" fontSize={11} dy={8} />
                  <YAxis tickLine={false} stroke="#94A3B8" fontSize={11} tickFormatter={(val) => `₹${val / 100000}L`} dx={-4} />
                  <Tooltip
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Gross Collection']}
                    labelFormatter={(label) => `Date: ${label}`}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: '12px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px',
                    }}
                    itemStyle={{ color: '#60A5FA', fontWeight: 600 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#2563EB"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#feeGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <div className="min-w-0 rounded-xl border border-slate-200/70 bg-slate-50 p-3">
              <span className="block text-[11px] font-semibold text-slate-500">Total Realized</span>
              <span className="block truncate text-sm font-bold text-slate-900">₹{feeCollected.toLocaleString('en-IN')}</span>
            </div>
            <div className="min-w-0 rounded-xl border border-rose-100 bg-rose-50/60 p-3">
              <span className="block text-[11px] font-semibold text-rose-600">Overdue Pending</span>
              <span className="block truncate text-sm font-bold text-rose-700">₹{feePending.toLocaleString('en-IN')}</span>
            </div>
            <div className="min-w-0 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
              <span className="block text-[11px] font-semibold text-emerald-700">Recovery Rate</span>
              <span className="block truncate text-sm font-bold text-emerald-800">{feePercentage}%</span>
            </div>
            <div className="min-w-0 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
              <span className="block text-[11px] font-semibold text-blue-700">Concessions Allowed</span>
              <span className="block truncate text-sm font-bold text-blue-800">₹{stats.totalConcession.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </Card>

        {/* Student Strength Donut Chart */}
        <Card className="flex min-w-0 flex-col justify-between">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <h2 className="cms-section-title">Student Enrollment</h2>
              <span className="shrink-0 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                {totalStudents} Total
              </span>
            </div>
            <p className="cms-section-sub">Distribution across wings & grades</p>
          </div>

          <div className="relative my-2 h-52 w-full min-w-0 sm:h-56">
            {STUDENT_STRENGTH_DATA.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={STUDENT_STRENGTH_DATA}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {STUDENT_STRENGTH_DATA.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${val} Students`, 'Enrolled']}
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderRadius: '10px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-4 text-center">
                <GraduationCap className="mb-1 h-8 w-8 text-slate-300" />
                <span className="text-xs font-semibold text-slate-500">No student records registered yet</span>
              </div>
            )}
            {STUDENT_STRENGTH_DATA.length > 0 && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-slate-900">{totalStudents}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Students</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
            {STUDENT_STRENGTH_DATA.length > 0 ? (
              STUDENT_STRENGTH_DATA.map(item => (
                <div key={item.name} className="flex min-w-0 items-center justify-between rounded-lg bg-slate-50 p-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="truncate font-medium text-slate-600">{item.name}</span>
                  </div>
                  <span className="ml-1 shrink-0 font-bold text-slate-800">{item.value}</span>
                </div>
              ))
            ) : (
              <div className="py-1 text-center text-xs text-slate-400 sm:col-span-2">
                Admit students to populate wing breakdown
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* Classroom Divisions Matrix */}
      <Card className="min-w-0 space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <School className="h-5 w-5 shrink-0 text-blue-600" />
              <h2 className="cms-section-title">Classroom Strength Matrix</h2>
            </div>
            <p className="cms-section-sub">Section capacities, room coordinators, and occupancy</p>
          </div>

          <div className="flex max-w-full items-center overflow-x-auto rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {(['All', 'Primary', 'Middle', 'Senior'] as const).map(wing => (
              <button
                key={wing}
                type="button"
                onClick={() => setSelectedWing(wing)}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1 transition-all ${
                  selectedWing === wing
                    ? 'bg-white font-bold text-blue-600 shadow-xs dark:bg-slate-900'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {wing === 'All' ? `All Classes (${classes.length})` : `${wing} Wing`}
              </button>
            ))}
          </div>
        </div>

        {filteredClasses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center dark:border-slate-800 dark:bg-slate-950/40">
            <p className="text-xs font-semibold text-slate-500">No classes configured yet.</p>
            <button
              type="button"
              onClick={() => setCurrentRoute('classes/class-list')}
              className="mt-2 cursor-pointer text-xs font-bold text-blue-600 hover:text-blue-700"
            >
              Add Classes in Hierarchy Setup →
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {filteredClasses.slice(0, 10).map(c => {
              const occupancyPct = c.capacity > 0 ? Math.round((c.totalStudents / c.capacity) * 100) : 0;
              return (
                <div
                  key={c.id}
                  onClick={() => setCurrentRoute('classes/class-list')}
                  className="group flex min-w-0 cursor-pointer flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition-all hover:border-blue-500 hover:bg-blue-50/30"
                >
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-extrabold text-slate-800 transition-colors group-hover:text-blue-600">
                        {c.name}
                      </span>
                      <span className="shrink-0 whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {c.sections.length} Sec
                      </span>
                    </div>

                    <p className="mb-2 truncate text-[11px] font-medium text-slate-500">
                      {c.classTeacher}
                    </p>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                        <span className="truncate text-slate-400">{c.totalStudents} / {c.capacity} Desks</span>
                        <span className={occupancyPct > 85 ? 'text-amber-600' : 'text-emerald-600'}>
                          {occupancyPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{ width: `${Math.min(occupancyPct, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[10px] font-semibold text-slate-400">
                    <span className="truncate">{c.roomNo}</span>
                    <span className="shrink-0 whitespace-nowrap text-blue-600 group-hover:underline">View Roster →</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Fee + Attendance row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h2 className="cms-section-title">Fee Collections & Outstanding Dues</h2>
              <p className="cms-section-sub">Defaulters, reminders, and recent receipts</p>
            </div>

            <div className="flex max-w-full items-center overflow-x-auto rounded-xl bg-slate-100 p-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <button
                type="button"
                onClick={() => setActiveFeeTab('defaulters')}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1 transition-all ${
                  activeFeeTab === 'defaulters'
                    ? 'bg-white font-bold text-rose-600 shadow-xs dark:bg-slate-900'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Overdue ({pendingFees.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveFeeTab('recentReceipts')}
                className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1 transition-all ${
                  activeFeeTab === 'recentReceipts'
                    ? 'bg-white font-bold text-blue-600 shadow-xs dark:bg-slate-900'
                    : 'hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Recent Receipts
              </button>
            </div>
          </div>

          {activeFeeTab === 'defaulters' ? (
            pendingFees.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-10 text-center text-xs text-slate-500 dark:bg-slate-950/40">
                <CheckCircle2 className="mx-auto mb-2 h-7 w-7 text-emerald-500" />
                <p className="font-bold text-slate-700 dark:text-slate-200">No overdue fee defaulters</p>
                <p className="mt-0.5 text-slate-400">All student fee dues are currently clear.</p>
              </div>
            ) : (
              <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                      <th className="whitespace-nowrap pb-3 pl-2">Student Name</th>
                      <th className="whitespace-nowrap pb-3">Class</th>
                      <th className="whitespace-nowrap pb-3">Total Due</th>
                      <th className="whitespace-nowrap pb-3">Due Date</th>
                      <th className="whitespace-nowrap pb-3">Status</th>
                      <th className="whitespace-nowrap pb-3 pr-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pendingFees.map(item => {
                      let badgeClass = 'bg-rose-100 text-rose-700 border-rose-200';
                      if (item.status === '5 Days Left') {
                        badgeClass = 'bg-amber-100 text-amber-700 border-amber-200';
                      } else if (item.status === '10 Days Left') {
                        badgeClass = 'bg-emerald-100 text-emerald-700 border-emerald-200';
                      }

                      return (
                        <tr key={item.id} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3.5 pl-2 font-bold text-slate-900 dark:text-white">
                            <div
                              onClick={() => {
                                setSelectedStudentId(item.studentId);
                                setCurrentRoute('students/student-profile');
                              }}
                              className="cursor-pointer transition-colors hover:text-blue-600"
                            >
                              {item.studentName}
                            </div>
                          </td>
                          <td className="whitespace-nowrap py-3.5 font-semibold text-slate-600 dark:text-slate-300">{item.className}</td>
                          <td className="whitespace-nowrap py-3.5 font-bold text-slate-900 dark:text-white">
                            ₹{item.totalDue.toLocaleString('en-IN')}
                          </td>
                          <td className="whitespace-nowrap py-3.5 font-medium text-slate-500">{item.dueDate}</td>
                          <td className="whitespace-nowrap py-3.5">
                            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${badgeClass}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap py-3.5 pr-2 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenFeeModal(item.studentName, item.totalDue)}
                                className="cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-blue-700"
                              >
                                Collect
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSendReminder(item.studentName, item.contact)}
                                className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                              >
                                Remind
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (
            recentFeeTransactions.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-10 text-center text-xs text-slate-500 dark:bg-slate-950/40">
                <Receipt className="mx-auto mb-2 h-7 w-7 text-slate-400" />
                <p className="font-bold text-slate-700 dark:text-slate-200">No payment vouchers recorded yet</p>
                <p className="mt-0.5 text-slate-400">Collect fee to generate printed tax receipts and vouchers.</p>
              </div>
            ) : (
              <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800">
                      <th className="whitespace-nowrap pb-3 pl-2">Receipt No</th>
                      <th className="whitespace-nowrap pb-3">Student</th>
                      <th className="whitespace-nowrap pb-3">Class</th>
                      <th className="whitespace-nowrap pb-3">Amount</th>
                      <th className="whitespace-nowrap pb-3">Payment Mode</th>
                      <th className="whitespace-nowrap pb-3 pr-2 text-right">Voucher</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentFeeTransactions.map(txn => (
                      <tr key={txn.id} className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="whitespace-nowrap py-3.5 pl-2 font-mono font-bold text-blue-600">{txn.receiptNo}</td>
                        <td className="whitespace-nowrap py-3.5 font-bold text-slate-900 dark:text-white">{txn.studentName}</td>
                        <td className="whitespace-nowrap py-3.5 text-slate-600 dark:text-slate-300">{txn.className}</td>
                        <td className="whitespace-nowrap py-3.5 font-extrabold text-emerald-700">₹{txn.amount.toLocaleString('en-IN')}</td>
                        <td className="whitespace-nowrap py-3.5 font-medium text-slate-500">{txn.paymentMode}</td>
                        <td className="whitespace-nowrap py-3.5 pr-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenReceipt(txn)}
                            className="ml-auto flex cursor-pointer items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:bg-slate-800"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>Print Voucher</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}
        </Card>

        <Card className="flex min-w-0 flex-col justify-between">
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <h2 className="cms-section-title">Today&apos;s Attendance</h2>
              <span className="shrink-0 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                {stats.todayAttendanceRate}% Overall
              </span>
            </div>
            <p className="cms-section-sub">Live attendance across batches</p>
          </div>

          <div className="relative my-2 h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ATTENDANCE_TODAY_DATA}
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {ATTENDANCE_TODAY_DATA.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => [`${val} Students`, 'Count']}
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderRadius: '10px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-extrabold text-emerald-600">{stats.todayAttendanceRate}%</span>
              <span className="text-[10px] font-bold uppercase text-slate-400">Present</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
            {ATTENDANCE_TODAY_DATA.map(item => (
              <div key={item.name} className="flex min-w-0 items-center justify-between rounded-lg bg-slate-50 p-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="truncate font-medium text-slate-600">{item.name}</span>
                </div>
                <span className="ml-1 shrink-0 font-bold text-slate-800">{item.value}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setCurrentRoute('attendance/daily-attendance')}
            className="mt-3 w-full cursor-pointer rounded-xl bg-blue-50 py-2.5 text-center text-xs font-bold text-blue-600 transition-colors hover:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-950/50"
          >
            Open Attendance Register
          </button>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 shrink-0 text-blue-600" />
              <h2 className="cms-section-title">Recent Alerts</h2>
            </div>
          </div>

          <div className="space-y-3">
            {notifications.length === 0 ? (
              <div className="rounded-xl bg-slate-50 py-6 text-center text-xs text-slate-400 dark:bg-slate-950/40">
                No active alerts right now.
              </div>
            ) : (
              notifications.slice(0, 4).map(item => (
                <div
                  key={item.id}
                  className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200/70 bg-slate-50 p-3 transition-colors hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-950/40"
                >
                  <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    item.type === 'fee' ? 'bg-amber-100 text-amber-700' :
                    item.type === 'admission' ? 'bg-emerald-100 text-emerald-700' :
                    item.type === 'meeting' ? 'bg-purple-100 text-purple-700' :
                    'bg-blue-100 text-blue-700'
                  }`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3 shrink-0" />
                      <span className="truncate">{item.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 shrink-0 text-blue-600" />
              <h2 className="cms-section-title">Admin Audit Feed</h2>
            </div>
            <span className="shrink-0 text-[11px] font-semibold text-slate-400">Live Sync</span>
          </div>

          <div className="relative space-y-4 pl-6 before:absolute before:bottom-2 before:left-2 before:top-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
            {activities.length === 0 ? (
              <div className="py-4 text-xs text-slate-400">
                No recent audit activities recorded. System is ready for live operational logs.
              </div>
            ) : (
              activities.slice(0, 5).map(act => (
                <div key={act.id} className="group relative min-w-0">
                  <div className="absolute -left-6 top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600 ring-4 ring-white dark:ring-slate-900" />
                  <div className="min-w-0">
                    <p className="break-words text-xs font-semibold text-slate-800 dark:text-slate-200">{act.description}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{act.timestamp}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <FeeCollectionModal
        isOpen={feeModalOpen}
        onClose={() => setFeeModalOpen(false)}
        defaultStudentName={selectedStudentForFee.name}
        defaultAmount={selectedStudentForFee.amount}
      />

      <AddStudentModal open={addStudentOpen} onClose={() => setAddStudentOpen(false)} />

      <ReceiptModal
        isOpen={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        receipt={selectedReceipt}
      />
    </div>
  );
};