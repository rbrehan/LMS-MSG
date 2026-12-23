import React, { useEffect, useMemo, useState } from "react";
import { backendClient } from "../../api/backendClient";
import { CalendarDays, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function StudentAttendance() {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [view, setView] = useState<"calendar" | "daily">("calendar");

  useEffect(() => {
    let mounted = true;
    backendClient
      .getStudentPortalAttendance()
      .then((result) => {
        if (mounted) setRecords(result.data || []);
      })
      .catch((e) => {
        if (mounted)
          setError(e instanceof Error ? e.message : "Unable to load attendance.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(
    () => records.filter((r) => String(r.attendance_date).startsWith(month)),
    [records, month]
  );

  const present = filtered.filter(
    (r) => r.status?.toLowerCase() === "present"
  ).length;
  const absent = filtered.filter(
    (r) => r.status?.toLowerCase() === "absent"
  ).length;
  const leave = filtered.filter(
    (r) => r.status?.toLowerCase() === "leave"
  ).length;
  const halfDay = filtered.filter(
    (r) => r.status?.toLowerCase() === "half day"
  ).length;
  const percentage = filtered.length
    ? Math.round((present / filtered.length) * 100)
    : 0;

  const first = new Date(`${month}-01T00:00:00`);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = first.getDay();
  const lookup = new Map(filtered.map((r) => [r.attendance_date, r]));

  if (loading) {
    return (
      <div className="p-6 text-sm text-slate-500 dark:text-slate-400 sm:p-8">
        Loading attendance...
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <section className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
          Student portal
        </p>
        <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
          My attendance
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
          View your daily attendance records and monthly summary.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex w-full flex-col gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
          <span className="shrink-0">Select month</span>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-900 dark:text-white sm:w-auto"
          />
        </label>

        <div className="flex w-full rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900 sm:w-auto">
          <button
            type="button"
            onClick={() => setView("calendar")}
            className={`flex-1 cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition sm:flex-initial ${
              view === "calendar"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setView("daily")}
            className={`flex-1 cursor-pointer rounded-lg px-4 py-2 text-xs font-bold transition sm:flex-initial ${
              view === "daily"
                ? "bg-blue-600 text-white"
                : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            Daily
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          [
            "Present",
            present,
            "text-emerald-700 dark:text-emerald-400",
            CheckCircle2,
          ],
          ["Absent", absent, "text-rose-700 dark:text-rose-400", XCircle],
          ["Leave", leave, "text-amber-700 dark:text-amber-400", Clock],
          [
            "Attendance",
            `${percentage}%`,
            "text-blue-700 dark:text-blue-400",
            CalendarDays,
          ],
        ].map(([label, value, color, Icon]: any) => (
          <div
            key={label}
            className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {label}
              </p>
              <Icon size={18} className={`shrink-0 ${color}`} />
            </div>
            <p className={`mt-2 text-xl font-extrabold sm:text-2xl ${color}`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {view === "calendar" ? (
        <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
          <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-white sm:mb-4 sm:text-base">
            {first.toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
            })}
          </h2>

          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 sm:gap-2 sm:text-xs">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="truncate py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1 sm:mt-3 sm:gap-2">
            {Array.from({ length: offset }, (_, i) => (
              <div key={`blank-${i}`} className="min-h-12 sm:min-h-16" />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const day = i + 1;
              const date = `${month}-${String(day).padStart(2, "0")}`;
              const record = lookup.get(date);
              const status = record?.status?.toLowerCase();
              const tone =
                status === "present"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900/60"
                  : status === "absent"
                    ? "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900/60"
                    : status === "leave"
                      ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900/60"
                      : status === "half day"
                        ? "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900/60"
                        : "bg-slate-50 text-slate-500 border-slate-100 dark:bg-slate-800/50 dark:text-slate-400 dark:border-slate-800";

              return (
                <div
                  key={date}
                  className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-xl border p-1 text-center sm:min-h-16 sm:p-2 ${tone}`}
                >
                  <p className="text-xs font-bold sm:text-sm">{day}</p>
                  <p className="mt-0.5 w-full truncate text-[8px] font-semibold sm:mt-1 sm:text-[10px]">
                    {record?.status || "—"}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300 sm:mt-5">
            <span>🟢 Present</span>
            <span>🔴 Absent</span>
            <span>🟡 Leave</span>
            <span>🔵 Half Day</span>
            <span>— Not marked</span>
          </div>
          <p className="mt-3 text-xs text-slate-400">
            Half days recorded: {halfDay}
          </p>
        </section>
      ) : (
        <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 p-4 text-sm font-bold text-slate-900 dark:border-slate-800 dark:text-white sm:p-5 sm:text-base">
            Daily attendance records
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5 sm:p-4">Date</th>
                  <th className="whitespace-nowrap px-4 py-3.5 sm:p-4">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 sm:p-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-700 dark:text-slate-200 sm:p-4">
                      {r.attendance_date}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900 dark:text-white sm:p-4">
                      {r.status}
                    </td>
                    <td className="break-words px-4 py-3.5 text-slate-500 dark:text-slate-400 sm:p-4">
                      {r.remarks || "—"}
                    </td>
                  </tr>
                ))}
                {!filtered.length && (
                  <tr>
                    <td
                      colSpan={3}
                      className="p-6 text-center text-slate-500 dark:text-slate-400"
                    >
                      No records for this month.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}