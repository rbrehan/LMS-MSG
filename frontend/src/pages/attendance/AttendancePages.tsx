import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Save,
  CheckCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Select } from '../../components/ui';

export const DailyAttendancePage: React.FC = () => {
  const { students, classes, showToast, addActivity, saveDailyAttendance } = useApp();
  const [selectedClass, setSelectedClass] = useState(() => classes[0]?.name || '');
  const [selectedSection, setSelectedSection] = useState(() => classes[0]?.sections[0] || 'A');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const [records, setRecords] = useState<Record<string, 'Present' | 'Absent' | 'Leave' | 'Half Day'>>(() => {
    const init: Record<string, 'Present' | 'Absent' | 'Leave' | 'Half Day'> = {};
    students.forEach((s) => {
      init[s.id] = 'Present';
    });
    return init;
  });

  useEffect(() => {
    if (classes[0] && !classes.some((item) => item.name === selectedClass)) {
      setSelectedClass(classes[0].name);
      setSelectedSection(classes[0].sections[0] || 'A');
    }
  }, [classes, selectedClass]);

  useEffect(() => {
    setRecords((prev) => {
      const next = { ...prev };
      students.forEach((student) => {
        if (!next[student.id]) next[student.id] = 'Present';
      });
      return next;
    });
  }, [students]);

  const selectedClassRecord = classes.find((item) => item.name === selectedClass);
  const filteredStudents = useMemo(
    () =>
      students.filter(
        (student) =>
          (!selectedClass || student.className.trim().toLowerCase() === selectedClass.trim().toLowerCase()) &&
          (!selectedSection || !student.section || student.section === selectedSection),
      ),
    [selectedClass, selectedSection, students],
  );

  const handleStatusChange = (studentId: string, status: 'Present' | 'Absent' | 'Leave' | 'Half Day') => {
    setRecords((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const markAllPresent = () => {
    const updated: Record<string, 'Present' | 'Absent' | 'Leave' | 'Half Day'> = {};
    filteredStudents.forEach((s) => {
      updated[s.id] = 'Present';
    });
    setRecords(updated);
    showToast('Attendance Updated', `Marked all students as Present for ${selectedClass}-${selectedSection}.`, 'info');
  };

  const handleSaveAttendance = async () => {
    if (filteredStudents.length === 0) {
      showToast('No Students', 'There are no students in the selected class and section.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const rows = filteredStudents.map((student) => ({
        studentId: student.id,
        studentName: student.name,
        rollNo: student.rollNo,
        className: student.className,
        section: student.section,
        status: records[student.id] || 'Present',
      }));
      await saveDailyAttendance(rows, attendanceDate, selectedClassRecord?.id);
      const presentCount = rows.filter((row) => row.status === 'Present').length;
      addActivity({
        description: `Daily attendance marked for ${selectedClass}-${selectedSection} (${presentCount} present)`,
        timestamp: 'Just now',
        type: 'attendance',
      });
      showToast('Attendance Saved', `Attendance recorded for ${attendanceDate}. Present: ${presentCount}/${rows.length}`, 'success');
    } catch (err: unknown) {
      showToast(
        'Attendance Save Failed',
        err instanceof Error ? err.message : 'Could not save attendance.',
        'danger',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="cms-panel flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <h2 className="cms-page-title">Daily Attendance Register</h2>
          <p className="text-xs text-slate-500">Record and verify daily classroom attendance by grade and section</p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:shrink-0">
          <button
            type="button"
            onClick={markAllPresent}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 sm:w-auto"
          >
            <CheckCheck className="h-4 w-4 shrink-0" />
            <span>Mark All Present</span>
          </button>
          <button
            type="button"
            onClick={handleSaveAttendance}
            disabled={saving}
            className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          >
            <Save className="h-4 w-4 shrink-0" />
            <span>{saving ? 'Saving…' : 'Save Attendance'}</span>
          </button>
        </div>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs sm:grid-cols-2 sm:p-4 lg:grid-cols-3">
        <Select
          label="Class"
          value={selectedClass}
          onChange={(value) => {
            setSelectedClass(value);
            setSelectedSection(classes.find((item) => item.name === value)?.sections[0] || 'A');
          }}
          className="w-full"
          size="sm"
          options={classes.map((item) => ({ value: item.name, label: item.name }))}
        />

        <Select
          label="Section"
          value={selectedSection}
          onChange={setSelectedSection}
          className="w-full"
          size="sm"
          options={(selectedClassRecord?.sections || ['A']).map((section) => ({
            value: section,
            label: `Section ${section}`,
          }))}
        />

        <div className="min-w-0 sm:col-span-2 lg:col-span-1">
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Attendance Date
          </label>
          <input
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800"
          />
        </div>
      </div>

      {/* Attendance Register Table */}
      <div className="cms-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3.5 whitespace-nowrap">Roll</th>
                <th className="px-3 py-3.5 whitespace-nowrap">Student Name</th>
                <th className="px-3 py-3.5 whitespace-nowrap">Admission No</th>
                <th className="px-3 py-3.5 whitespace-nowrap">Status Indicator</th>
                <th className="px-4 py-3.5 text-right whitespace-nowrap">Attendance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.map((student) => {
                const currentStatus = records[student.id] || 'Present';
                return (
                  <tr key={student.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                      #{student.rollNo}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={student.avatar}
                          alt={student.name}
                          className="h-7 w-7 shrink-0 rounded-full object-cover"
                        />
                        <span className="font-bold text-slate-800">{student.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-slate-500 whitespace-nowrap">
                      {student.admissionNo}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          currentStatus === 'Present'
                            ? 'bg-emerald-100 text-emerald-700'
                            : currentStatus === 'Absent'
                            ? 'bg-rose-100 text-rose-700'
                            : currentStatus === 'Leave'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-indigo-100 text-indigo-700'
                        }`}
                      >
                        {currentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1 rounded-xl border border-slate-200/60 bg-slate-100 p-1">
                        {(['Present', 'Absent', 'Leave', 'Half Day'] as const).map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => handleStatusChange(student.id, mode)}
                            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all ${
                              currentStatus === mode
                                ? mode === 'Present'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : mode === 'Absent'
                                  ? 'bg-rose-600 text-white shadow-xs'
                                  : mode === 'Leave'
                                  ? 'bg-amber-500 text-white shadow-xs'
                                  : 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900'
                            }`}
                          >
                            {mode === 'Half Day' ? 'Half' : mode}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No students match the selected class and section.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const StudentAttendancePage: React.FC = () => {
  const { students, attendanceRecords } = useApp();
  const [selectedStudentId, setSelectedStudentId] = useState(() => students[0]?.id || '');
  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const selectedStudent = students.find((s) => s.id === selectedStudentId) || students[0] || null;

  const monthRecords = useMemo(
    () =>
      attendanceRecords.filter(
        (record) =>
          record.studentId === selectedStudent?.id &&
          record.attendanceDate.startsWith(selectedMonth),
      ),
    [attendanceRecords, selectedMonth, selectedStudent?.id],
  );
  const recordByDate = useMemo(
    () => new Map(monthRecords.map((record) => [record.attendanceDate.slice(0, 10), record.status])),
    [monthRecords],
  );
  const daysInMonth = useMemo(() => {
    const [year = new Date().getFullYear(), month = new Date().getMonth() + 1] = selectedMonth.split('-').map(Number);
    const count = new Date(year, month, 0).getDate();
    return Array.from({ length: count }, (_, index) => {
      const day = index + 1;
      const date = `${selectedMonth}-${String(day).padStart(2, '0')}`;
      return {
        day,
        status: recordByDate.get(date),
        isSunday: new Date(year, month - 1, day).getDay() === 0,
      };
    });
  }, [recordByDate, selectedMonth]);
  const attendanceRate = useMemo(() => {
    if (monthRecords.length === 0) return 0;
    const earned = monthRecords.reduce(
      (sum, record) => sum + (record.status === 'Present' ? 1 : record.status === 'Half Day' ? 0.5 : 0),
      0,
    );
    return Math.round((earned / monthRecords.length) * 1000) / 10;
  }, [monthRecords]);
  const monthLabel = new Date(`${selectedMonth}-01T00:00:00`).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  if (!selectedStudent) {
    return (
      <div className="min-w-0 space-y-5">
        <div className="cms-panel p-4 sm:p-6">
          <h2 className="cms-page-title">Student Monthly Attendance Heatmap</h2>
          <p className="text-xs text-slate-500">Day-by-day attendance calendar and session participation rate</p>
        </div>
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-12">
          <h3 className="text-sm font-bold text-slate-800">No Enrolled Students</h3>
          <p className="text-xs text-slate-500">Enrol students to track monthly attendance patterns and participation rates.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <div className="cms-panel flex flex-col justify-between gap-4 p-4 sm:p-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <h2 className="cms-page-title">Student Monthly Attendance Heatmap</h2>
          <p className="text-xs text-slate-500">Day-by-day attendance calendar and session participation rate</p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end lg:w-auto">
          <div className="w-full sm:w-56">
            <label className="mb-1 block text-[10px] font-bold text-slate-500">Student</label>
            <Select
              value={selectedStudent.id}
              onChange={setSelectedStudentId}
              size="sm"
              className="w-full"
              options={students.map((s) => ({
                value: s.id,
                label: `${s.name} (${s.className})`,
              }))}
            />
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-[10px] font-bold text-slate-500">Month</label>
            <input
              type="month"
              value={selectedMonth}
              onChange={(event) => setSelectedMonth(event.target.value)}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
            />
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-sm font-bold text-slate-800">
            {monthLabel} Attendance Log for {selectedStudent.name}
          </h3>
          <span className="w-fit rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            {monthRecords.length > 0 ? `${attendanceRate}%` : 'No marked days'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs sm:grid-cols-5 md:grid-cols-7">
          {daysInMonth.map((d) => (
            <div
              key={d.day}
              className={`min-w-0 rounded-xl border p-2.5 text-xs font-bold sm:p-3 ${
                !d.status && d.isSunday
                  ? 'border-slate-200 bg-slate-100 text-slate-400'
                  : !d.status
                  ? 'border-slate-200 bg-white text-slate-400'
                  : d.status === 'Absent'
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : d.status === 'Leave'
                  ? 'border-amber-200 bg-amber-50 text-amber-700'
                  : d.status === 'Half Day'
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
            >
              <span className="block text-sm">{d.day}</span>
              <span className="block truncate text-[10px] font-normal">
                {d.status || (d.isSunday ? 'Sunday' : 'Unmarked')}
              </span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs font-medium text-slate-600 sm:gap-4">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-md bg-emerald-500" /> Present
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-md bg-rose-500" /> Absent
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-md bg-amber-500" /> Approved Leave
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-md bg-indigo-500" /> Half Day
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 shrink-0 rounded-md bg-slate-300" /> Weekend Holiday
          </span>
        </div>
      </div>
    </div>
  );
};

export const BatchAttendancePage: React.FC = () => {
  const { batches, students, attendanceRecords } = useApp();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const groups = useMemo(() => {
    const definitions =
      batches.length > 0
        ? batches.map((batch) => ({ id: batch.id, name: batch.name, grades: batch.grades }))
        : Array.from(new Set(students.map((student) => student.className).filter(Boolean))).map((className) => ({
            id: className,
            name: className,
            grades: className,
          }));

    return definitions.map((group) => {
      const members = students.filter((student) => {
        if (batches.length === 0) return student.className === group.name;
        if (student.batchId === group.id || student.batchName === group.name) return true;
        const grades = group.grades
          .split(',')
          .map((grade) => grade.trim().toLowerCase())
          .filter(Boolean);
        return grades.some(
          (grade) =>
            student.className.toLowerCase() === grade ||
            student.className.toLowerCase().includes(grade),
        );
      });
      const memberIds = new Set(members.map((student) => student.id));
      const records = attendanceRecords.filter(
        (record) =>
          record.attendanceDate.slice(0, 10) === selectedDate &&
          (record.batchId === group.id || memberIds.has(record.studentId)),
      );
      const present = records.filter((record) => record.status === 'Present').length;
      const halfDay = records.filter((record) => record.status === 'Half Day').length;
      const absent = records.filter((record) => record.status === 'Absent').length;
      const leave = records.filter((record) => record.status === 'Leave').length;
      const rate = records.length > 0 ? Math.round(((present + halfDay * 0.5) / records.length) * 1000) / 10 : 0;
      return { ...group, students: members.length, marked: records.length, present, absent, leave, halfDay, rate };
    });
  }, [attendanceRecords, batches, selectedDate, students]);

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <div className="cms-panel flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <h2 className="cms-page-title">Batch &amp; Shift-wise Attendance Summary</h2>
          <p className="text-xs text-slate-500">Comparative attendance performance across academic sessions</p>
        </div>
        <input
          type="date"
          value={selectedDate}
          onChange={(event) => setSelectedDate(event.target.value)}
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold sm:w-auto"
        />
      </div>

      {groups.length === 0 ? (
        <div className="cms-panel p-8 text-center text-xs text-slate-500 sm:p-12">
          No batches, classes, or students are available for attendance reporting.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <div key={group.id} className="cms-panel min-w-0 space-y-4 p-4 sm:p-6">
              <div>
                <h3 className="truncate text-sm font-bold text-slate-800">{group.name}</h3>
                <p className="text-[10px] text-slate-400">
                  {group.marked} of {group.students} students marked
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4">
                <div className="rounded-lg bg-emerald-50 p-2 text-emerald-800">
                  <span className="block text-[10px] text-slate-500">Present</span>
                  <span className="text-sm font-bold">{group.present}</span>
                </div>
                <div className="rounded-lg bg-rose-50 p-2 text-rose-800">
                  <span className="block text-[10px] text-slate-500">Absent</span>
                  <span className="text-sm font-bold">{group.absent}</span>
                </div>
                <div className="rounded-lg bg-amber-50 p-2 text-amber-800">
                  <span className="block text-[10px] text-slate-500">Leave</span>
                  <span className="text-sm font-bold">{group.leave}</span>
                </div>
                <div className="rounded-lg bg-blue-50 p-2 text-blue-800">
                  <span className="block text-[10px] text-slate-500">Rate</span>
                  <span className="text-sm font-bold">{group.marked ? `${group.rate}%` : '—'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const AttendanceReportsPage: React.FC = () => {
  const { students, attendanceRecords, showToast } = useApp();
  const cutoff = useMemo(() => {
    const value = new Date();
    value.setDate(value.getDate() - 90);
    return value.toISOString().slice(0, 10);
  }, []);
  const lowAttendanceStudents = useMemo(
    () =>
      students
        .map((student) => {
          const records = attendanceRecords.filter(
            (record) => record.studentId === student.id && record.attendanceDate.slice(0, 10) >= cutoff,
          );
          if (records.length === 0) return null;
          const earned = records.reduce(
            (sum, record) => sum + (record.status === 'Present' ? 1 : record.status === 'Half Day' ? 0.5 : 0),
            0,
          );
          const rate = Math.round((earned / records.length) * 1000) / 10;
          return rate < 75 ? { student, rate, marked: records.length } : null;
        })
        .filter(Boolean) as Array<{ student: (typeof students)[number]; rate: number; marked: number }>,
    [attendanceRecords, cutoff, students],
  );

  const handleReminder = (emailOrPhone: string) => {
    showToast(
      'Not configured',
      `SMS/WhatsApp reminders are not enabled yet${emailOrPhone ? ` for ${emailOrPhone}` : ''}.`,
      'warning',
    );
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <div className="cms-panel p-4 sm:p-6">
        <h2 className="cms-page-title">Attendance Analytics &amp; Defaulter Reports</h2>
        <p className="text-xs text-slate-500">Automated alerts for students with attendance below 75% threshold</p>
      </div>

      <div className="cms-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-600">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Low Attendance Defaulters List (&lt;75%)</span>
          </div>
        </div>

        {lowAttendanceStudents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 sm:p-12">
            No students with marked attendance below 75% in the last 90 days.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3.5 whitespace-nowrap">Student</th>
                  <th className="px-3 py-3.5 whitespace-nowrap">Class</th>
                  <th className="px-3 py-3.5 whitespace-nowrap">Attendance Rate</th>
                  <th className="px-3 py-3.5 whitespace-nowrap">Parent Contact</th>
                  <th className="px-4 py-3.5 text-right whitespace-nowrap">Action Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {lowAttendanceStudents.map(({ student, rate, marked }) => (
                  <tr key={student.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-bold text-slate-800 whitespace-nowrap">{student.name}</td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {student.className} {student.section}
                    </td>
                    <td className="px-3 py-3.5 font-extrabold text-rose-600 whitespace-nowrap">
                      {rate}% <span className="font-normal text-slate-400">({marked} days)</span>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      {student.parentName || 'Parent'} ({student.parentPhone || 'No phone'})
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleReminder(student.parentPhone)}
                        className="cursor-pointer rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-bold text-amber-700 hover:bg-amber-200"
                      >
                        Send Reminder
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};