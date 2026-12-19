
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
    backendClient.getStudentPortalAttendance()
      .then((result) => {
        if (mounted) setRecords(result.data || []);
      })
      .catch((e) => {
        if (mounted) setError(e instanceof Error ? e.message : "Unable to load attendance.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, []);

  const filtered = useMemo(
    () => records.filter((r) => String(r.attendance_date).startsWith(month)),
    [records, month]
  );

  const present = filtered.filter((r) => r.status?.toLowerCase() === "present").length;
  const absent = filtered.filter((r) => r.status?.toLowerCase() === "absent").length;
  const leave = filtered.filter((r) => r.status?.toLowerCase() === "leave").length;
  const halfDay = filtered.filter((r) => r.status?.toLowerCase() === "half day").length;
  const percentage = filtered.length
    ? Math.round((present / filtered.length) * 100)
    : 0;

  const first = new Date(`${month}-01T00:00:00`);
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const offset = first.getDay();
  const lookup = new Map(filtered.map((r) => [r.attendance_date, r]));

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading attendance...</div>;

  return (
    <div className="space-y-5">
      <section>
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">Student portal</p>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">My attendance</h1>
        <p className="mt-1 text-sm text-slate-500">View your daily attendance records and monthly summary.</p>
      </section>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="text-xs font-semibold text-slate-600">
          Select month
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="ml-3 rounded-xl border border-slate-200 bg-white px-3 py-2" />
        </label>
        <div className="flex rounded-xl border bg-white p-1">
          <button onClick={() => setView("calendar")} className={`rounded-lg px-4 py-2 text-xs font-bold ${view === "calendar" ? "bg-blue-600 text-white" : "text-slate-600"}`}>Monthly</button>
          <button onClick={() => setView("daily")} className={`rounded-lg px-4 py-2 text-xs font-bold ${view === "daily" ? "bg-blue-600 text-white" : "text-slate-600"}`}>Daily</button>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        {[
          ["Present", present, "text-emerald-700", CheckCircle2],
          ["Absent", absent, "text-rose-700", XCircle],
          ["Leave", leave, "text-amber-700", Clock],
          ["Attendance", `${percentage}%`, "text-blue-700", CalendarDays]
        ].map(([label, value, color, Icon]: any) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500">{label}</p>
              <Icon size={18} className={color} />
            </div>
            <p className={`mt-2 text-2xl font-extrabold ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {view === "calendar" ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 font-bold text-slate-900">
            {first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          </h2>
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="mt-3 grid grid-cols-7 gap-2">
            {Array.from({ length: offset }, (_, i) => <div key={`blank-${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const day = i + 1;
              const date = `${month}-${String(day).padStart(2, "0")}`;
              const record = lookup.get(date);
              const status = record?.status?.toLowerCase();
              const tone =
                status === "present" ? "bg-emerald-100 text-emerald-800 border-emerald-200" :
                status === "absent" ? "bg-rose-100 text-rose-800 border-rose-200" :
                status === "leave" ? "bg-amber-100 text-amber-800 border-amber-200" :
                status === "half day" ? "bg-indigo-100 text-indigo-800 border-indigo-200" :
                "bg-slate-50 text-slate-500 border-slate-100";
              return (
                <div key={date} className={`min-h-16 rounded-xl border p-2 text-center ${tone}`}>
                  <p className="font-bold">{day}</p>
                  <p className="mt-1 text-[9px] font-semibold">{record?.status || "—"}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-600">
            <span>🟢 Present</span><span>🔴 Absent</span><span>🟡 Leave</span><span>🔵 Half Day</span><span>— Not marked</span>
          </div>
          <p className="mt-3 text-xs text-slate-400">Half days recorded: {halfDay}</p>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b p-5 font-bold text-slate-900">Daily attendance records</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr><th className="p-4">Date</th><th className="p-4">Status</th><th className="p-4">Remarks</th></tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-4">{r.attendance_date}</td>
                    <td className="p-4 font-semibold">{r.status}</td>
                    <td className="p-4 text-slate-500">{r.remarks || "—"}</td>
                  </tr>
                ))}
                {!filtered.length && <tr><td colSpan={3} className="p-6 text-center text-slate-500">No records for this month.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
