import React, { useEffect, useState } from "react";
import { backendClient } from "../../api/backendClient";
import { useApp } from "../../context/AppContext";
import {
  BookOpen, ClipboardList, CalendarDays, Wallet,
  GraduationCap, UserRound, ArrowUpRight, RefreshCw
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
      const dynamicQuizzes = (performance.quizzes || []).map(
        (quiz: any) => {
          const start = new Date(quiz.start_time).getTime();
          const end = new Date(quiz.end_time).getTime();
          const attempts = quiz.attempts || [];
          const attempt =
            quiz.attempt ||
            attempts.find((item: any) => item.student_id === performance.student?.id) ||
            attempts[0] ||
            null;

          return {
            ...quiz,
            availability:
              now < start
                ? "upcoming"
                : now > end
                  ? "closed"
                  : "available",
            attempt,
          };
        }
      );

      setData(dashboard.data);
      setFees(feeData.data);
      setAssignments(dynamicAssignments);
      setQuizzes(dynamicQuizzes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Dashboard failed to load."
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
    return <div className="p-8 text-sm text-slate-500">Loading your dashboard...</div>;
  }

  if (error) {
    return (
      <div className="m-6 rounded-2xl border border-red-200 bg-red-50 p-5">
        <p className="font-semibold text-red-700">{error}</p>
        <button onClick={() => void load()} className="mt-3 text-sm font-bold text-blue-700">
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  const student = data.student;
  const summary = data.summary;
  const name = student.name || "Student";
  const initials = name.split(" ").map((v: string) => v[0]).slice(0, 2).join("");
  const feeSummary = fees?.summary || { totalDue: 0, paid: 0, pending: 0 };

  const cards = [
    {
      title: "Assignments",
      value: assignments.filter((a) => !a.submission).length,
      caption: "Awaiting submission",
      icon: ClipboardList,
      color: "blue",
      route: "student/assignments"
    },
    {
      title: "Available quizzes",
      value: quizzes.filter((q) => q.availability === "available" && !q.attempt).length,
      caption: "Ready to attempt",
      icon: BookOpen,
      color: "violet",
      route: "student/quizzes"
    },
    {
      title: "Attendance",
      value: `${summary.attendancePercentage}%`,
      caption: `${summary.present} days present`,
      icon: CalendarDays,
      color: "emerald",
      route: "student/attendance"
    },
    {
      title: "Pending fees",
      value: `₹${feeSummary.pending.toLocaleString("en-IN")}`,
      caption: "Outstanding balance",
      icon: Wallet,
      color: "amber",
      route: "student/fees"
    }
  ];

  return (
    <main className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-blue-900 to-sky-600 p-6 text-white shadow-sm sm:p-8">
        <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/15 text-xl font-extrabold ring-1 ring-white/20">
              {initials}
            </div>
            <div>
              <p className="text-sm text-blue-100">Student Portal</p>
              <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                Welcome, {name}
              </h1>
              <p className="mt-2 text-xs text-blue-100">
                {student.student_id || "Student"} · Roll {student.roll_no || "Not assigned"}
              </p>
            </div>
          </div>
          <button
            onClick={() => void load()}
            className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold hover:bg-white/20"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              onClick={() => navigate(card.route)}
              className="group rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-700">
                  <Icon size={20} />
                </span>
                <ArrowUpRight size={18} className="text-slate-300 group-hover:text-blue-600" />
              </div>
              <p className="mt-5 text-sm font-semibold text-slate-500">{card.title}</p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">{card.value}</p>
              <p className="mt-1 text-xs text-slate-400">{card.caption}</p>
            </button>
          );
        })}
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        {/* <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Academic progress
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">My results</h2>
            </div>
            <GraduationCap className="text-blue-600" size={24} />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Published results</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {summary.publishedResults}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Submissions</p>
              <p className="mt-2 text-2xl font-extrabold text-slate-900">
                {summary.submissions}
              </p>
            </div>
          </div>
          <button onClick={() => navigate("student/results")} className="mt-4 text-xs font-bold text-blue-700">
            View examination results →
          </button>
        </div> */}

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <Wallet size={23} className="text-amber-600" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Fee overview</p>
              <h2 className="text-lg font-bold text-slate-900">Payment summary</h2>
            </div>
          </div>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Total fees</span><b>₹{feeSummary.totalDue.toLocaleString("en-IN")}</b></div>
            <div className="flex justify-between"><span className="text-slate-500">Paid</span><b className="text-emerald-700">₹{feeSummary.paid.toLocaleString("en-IN")}</b></div>
            <div className="flex justify-between"><span className="text-slate-500">Pending</span><b className="text-rose-700">₹{feeSummary.pending.toLocaleString("en-IN")}</b></div>
          </div>
          <button onClick={() => navigate("student/fees")} className="mt-4 text-xs font-bold text-blue-700">
            View fee details and receipts →
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <UserRound size={22} className="text-blue-600" />
          <div>
            <h2 className="font-bold text-slate-900">Student information</h2>
            <p className="text-xs text-slate-500">Your registered academic profile</p>
          </div>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div><p className="text-xs text-slate-400">Name</p><p className="mt-1 text-sm font-semibold">{student.name}</p></div>
          <div><p className="text-xs text-slate-400">Email</p><p className="mt-1 text-sm font-semibold">{student.email || "—"}</p></div>
          <div><p className="text-xs text-slate-400">Student ID</p><p className="mt-1 text-sm font-semibold">{student.student_id || "—"}</p></div>
          <div><p className="text-xs text-slate-400">Roll number</p><p className="mt-1 text-sm font-semibold">{student.roll_no || "—"}</p></div>
        </div>
      </section>
    </main>
  );
}