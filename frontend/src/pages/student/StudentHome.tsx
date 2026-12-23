import React, { useEffect, useState } from "react";
import { backendClient } from "../../api/backendClient";
import { useApp } from "../../context/AppContext";
import {
  BookOpen,
  ClipboardList,
  CalendarDays,
  Wallet,
  UserRound,
  ArrowUpRight,
  RefreshCw,
} from "lucide-react";

export default function StudentHome() {
  const { setCurrentRoute } = useApp();
  const [data, setData] = useState<any>(null);
  const [fees, setFees] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [quizzes, setQuizzes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");

    try {
      const [dashboard, feeData, performanceData] = await Promise.all([
        backendClient.getStudentDashboard(),
        backendClient.getStudentFees(),
        backendClient.getStudentPerformance(),
      ]);

      const performance = performanceData.data;
      const now = Date.now();

      // Use the actual student assignment/submission tables.
      const submissionMap = new Map(
        (performance.submissions || []).map((submission: any) => [
          submission.assignment_id,
          submission,
        ])
      );

      const dynamicAssignments = (performance.assignments || []).map(
        (assignment: any) => ({
          ...assignment,
          submission: submissionMap.get(assignment.id) || null,
        })
      );

      // Use the actual quiz scheduling columns: start_time and end_time.
      const dynamicQuizzes = (performance.quizzes || []).map((quiz: any) => {
        const start = new Date(quiz.start_time).getTime();
        const end = new Date(quiz.end_time).getTime();
        const attempts = quiz.attempts || [];
        const attempt =
          quiz.attempt ||
          attempts.find(
            (item: any) => item.student_id === performance.student?.id
          ) ||
          attempts[0] ||
          null;

        return {
          ...quiz,
          availability:
            now < start ? "upcoming" : now > end ? "closed" : "available",
          attempt,
        };
      });

      setData(dashboard.data);
      setFees(feeData.data);
      setAssignments(dynamicAssignments);
      setQuizzes(dynamicQuizzes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Dashboard failed to load."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const navigate = (route: string) => setCurrentRoute(route);

  if (loading) {
    return (
      <div className="p-6 text-sm text-slate-500 dark:text-slate-400 sm:p-8">
        Loading your dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="m-4 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-900/60 dark:bg-red-950/50 sm:m-6 sm:p-5">
        <p className="break-words font-semibold text-red-700 dark:text-red-300">
          {error}
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-3 cursor-pointer text-sm font-bold text-blue-700 hover:underline dark:text-blue-400"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  const student = data.student;
  const summary = data.summary;
  const name = student.name || "Student";
  const initials =
    name
      .trim()
      .split(/\s+/)
      .map((v: string) => v[0] || "")
      .slice(0, 2)
      .join("")
      .toUpperCase() || "S";
  const feeSummary = fees?.summary || { totalDue: 0, paid: 0, pending: 0 };

  const cards = [
    {
      title: "Assignments",
      value: assignments.filter((a) => !a.submission).length,
      caption: "Awaiting submission",
      icon: ClipboardList,
      route: "student/assignments",
    },
    {
      title: "Available quizzes",
      value: quizzes.filter((q) => q.availability === "available" && !q.attempt)
        .length,
      caption: "Ready to attempt",
      icon: BookOpen,
      route: "student/quizzes",
    },
    {
      title: "Attendance",
      value: `${summary.attendancePercentage}%`,
      caption: `${summary.present} days present`,
      icon: CalendarDays,
      route: "student/attendance",
    },
    {
      title: "Pending fees",
      value: `₹${feeSummary.pending.toLocaleString("en-IN")}`,
      caption: "Outstanding balance",
      icon: Wallet,
      route: "student/fees",
    },
  ];

  return (
    <main className="min-w-0 space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-sky-600 p-5 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-lg font-extrabold ring-1 ring-white/20 sm:h-16 sm:w-16 sm:text-xl">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-blue-100 sm:text-sm">Student Portal</p>
              <h1 className="mt-0.5 truncate text-xl font-extrabold sm:mt-1 sm:text-3xl">
                Welcome, {name}
              </h1>
              <p className="mt-1.5 break-words text-xs text-blue-100 sm:mt-2">
                {student.student_id || "Student"} · Roll{" "}
                {student.roll_no || "Not assigned"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void load()}
            className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold transition hover:bg-white/20 sm:w-auto sm:justify-start"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => navigate(card.route)}
              className="group flex min-w-0 cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700 sm:p-5"
            >
              <div className="flex w-full items-center justify-between">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  <Icon size={20} />
                </span>
                <ArrowUpRight
                  size={18}
                  className="shrink-0 text-slate-300 transition group-hover:text-blue-600 dark:text-slate-600 dark:group-hover:text-blue-400"
                />
              </div>
              <p className="mt-4 truncate text-sm font-semibold text-slate-500 dark:text-slate-400 sm:mt-5">
                {card.title}
              </p>
              <p className="mt-1 truncate text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                {card.value}
              </p>
              <p className="mt-1 truncate text-xs text-slate-400">
                {card.caption}
              </p>
            </button>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex items-center gap-3">
            <Wallet size={23} className="shrink-0 text-amber-600" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Fee overview
              </p>
              <h2 className="truncate text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                Payment summary
              </h2>
            </div>
          </div>

          <div className="mt-5 space-y-3 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">
                Total fees
              </span>
              <b className="text-slate-900 dark:text-white">
                ₹{feeSummary.totalDue.toLocaleString("en-IN")}
              </b>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Paid</span>
              <b className="text-emerald-700 dark:text-emerald-400">
                ₹{feeSummary.paid.toLocaleString("en-IN")}
              </b>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 dark:text-slate-400">Pending</span>
              <b className="text-rose-700 dark:text-rose-400">
                ₹{feeSummary.pending.toLocaleString("en-IN")}
              </b>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("student/fees")}
            className="mt-4 cursor-pointer text-xs font-bold text-blue-700 hover:underline dark:text-blue-400"
          >
            View fee details and receipts →
          </button>
        </div>

        <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <div className="flex items-center gap-3">
            <UserRound size={22} className="shrink-0 text-blue-600 dark:text-blue-400" />
            <div className="min-w-0">
              <h2 className="truncate font-bold text-slate-900 dark:text-white">
                Student information
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Your registered academic profile
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-400">Name</p>
              <p className="mt-1 truncate text-sm font-semibold text-slate-800 dark:text-white">
                {student.name}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400">Email</p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-800 dark:text-white">
                {student.email || "—"}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400">Student ID</p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-800 dark:text-white">
                {student.student_id || "—"}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-400">Roll number</p>
              <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-white">
                {student.roll_no || "—"}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}