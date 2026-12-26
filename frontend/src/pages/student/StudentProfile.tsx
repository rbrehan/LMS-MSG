
import React, { useEffect, useState, type ReactNode } from "react";
import {
  UserRound,
  GraduationCap,
  Users,
  School,
  BookOpen,
  CalendarDays,
  Wallet,
  MapPin,
  Phone,
  Mail,
  HeartPulse,
  Award,
  RefreshCw,
  ShieldCheck,
  Clock,
  UserCheck,
} from "lucide-react";

import { backendClient } from "../../api/backendClient";

function display(value: any): string {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return String(value);
}

function formatDate(value: any): string {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatMoney(value: any): string {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0] || "")
      .slice(0, 2)
      .join("")
      .toUpperCase() || "ST"
  );
}

function ProfileField({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {label}
      </p>
      <div className="mt-1.5 break-words text-sm font-semibold leading-5 text-slate-800 dark:text-slate-100">
        {value || "Not provided"}
      </div>
    </div>
  );
}

function ProfileSection({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description?: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 dark:border-slate-800 sm:px-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
          {icon}
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {description}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
        {children}
      </div>
    </section>
  );
}

export default function StudentProfile() {
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    let inFlight = false;

    const loadProfile = async (initial = false) => {
      if (inFlight) return;

      inFlight = true;

      if (initial) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      try {
        const response = await backendClient.getStudentProfile();

        if (!mounted) return;

        setProfile(response.data || null);
        setError("");
      } catch (err) {
        if (!mounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your student profile."
        );
      } finally {
        inFlight = false;

        if (mounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadProfile(true);

    // Refresh when the student returns to the profile tab.
    const onFocus = () => {
      if (document.visibilityState === "visible") {
        void loadProfile(false);
      }
    };

    window.addEventListener("focus", onFocus);

    // Pick up changes made by admin/staff without requiring logout.
    const interval = window.setInterval(() => {
      void loadProfile(false);
    }, 30000);

    return () => {
      mounted = false;
      window.removeEventListener("focus", onFocus);
      window.clearInterval(interval);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[280px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Loading your profile...
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="m-4 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
        <p className="font-semibold">Unable to load your profile.</p>
        <p className="mt-1">{error || "Student profile was not found."}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-3 font-bold underline"
        >
          Reload page
        </button>
      </div>
    );
  }

  const p = profile;
  const name = p.name || "Student";
  const status = String(p.status || "active");
  const subjects: string[] =
    Array.isArray(p.enrolled_subjects) && p.enrolled_subjects.length
      ? p.enrolled_subjects
      : Array.isArray(p.subject_names)
        ? p.subject_names
        : [];

  const totalFee = Number(p.total_fee || 0);
  const paidFee = Number(p.paid_fee || 0);
  const pendingFee = Math.max(0, totalFee - paidFee);

  return (
    <main className="min-w-0 space-y-5 pb-8">
      {/* Profile header */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-blue-950/40 sm:p-7">
        <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-blue-200/30 blur-3xl dark:bg-blue-500/10" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-blue-100 text-2xl font-extrabold text-blue-800 shadow-md dark:border-slate-700 dark:bg-blue-950 dark:text-blue-200">
            {p.profile_photo_url ? (
              <img
                src={p.profile_photo_url}
                alt={name}
                className="h-full w-full object-cover"
              />
            ) : (
              initials(name)
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-blue-700 dark:text-blue-400">
              Student profile
            </p>

            <h1 className="mt-1 break-words text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {name}
            </h1>

            <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
              {display(p.email)}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
                Admission ID: {display(p.student_id)}
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  status === "active"
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                }`}
              >
                {status.toUpperCase()}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => window.location.reload()}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          The latest refresh failed. The profile below shows the last successfully loaded information.
          {" "}
          {error}
        </div>
      )}

      {/* Quick overview */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
            <GraduationCap className="h-5 w-5" />
            <span className="text-xs font-bold">Class</span>
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            {display(p.class_name)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Section {display(p.section)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
            <CalendarDays className="h-5 w-5" />
            <span className="text-xs font-bold">Attendance</span>
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            {Number(p.attendance_rate || 0)}%
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Recorded attendance rate
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-violet-700 dark:text-violet-400">
            <Award className="h-5 w-5" />
            <span className="text-xs font-bold">Academic level</span>
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            {display(p.academic_level)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Current classification
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
            <BookOpen className="h-5 w-5" />
            <span className="text-xs font-bold">Enrolled subjects</span>
          </div>
          <p className="mt-3 text-xl font-extrabold text-slate-900 dark:text-white">
            {subjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Subjects linked to your record
          </p>
        </div>
      </section>

      {/* Personal information */}
      <ProfileSection
        title="Personal information"
        description="Your personal and identification details"
        icon={<UserRound className="h-5 w-5" />}
      >
        <ProfileField label="Full name" value={display(p.name)} />
        <ProfileField label="Admission number" value={display(p.student_id)} />
        <ProfileField label="Roll number" value={display(p.roll_no)} />
        <ProfileField label="Email address" value={display(p.email)} />
        <ProfileField label="Gender" value={display(p.gender)} />
        <ProfileField label="Date of birth" value={formatDate(p.date_of_birth)} />
        <ProfileField label="Blood group" value={display(p.blood_group)} />
        <ProfileField label="Emergency contact" value={display(p.emergency_contact)} />
        <ProfileField label="Residential address" value={display(p.address)} />
      </ProfileSection>

      {/* Academic information */}
      <ProfileSection
        title="Academic & admission details"
        description="Your class, enrolment, and academic information"
        icon={<GraduationCap className="h-5 w-5" />}
      >
        <ProfileField label="Class" value={display(p.class_name)} />
        <ProfileField label="Section" value={display(p.section)} />
        <ProfileField label="Batch" value={display(p.batch_name)} />
        <ProfileField label="Roll number" value={display(p.roll_no)} />
        <ProfileField label="Admission date" value={formatDate(p.admission_date)} />
        <ProfileField label="Admission category" value={display(p.admission_category)} />
        <ProfileField label="Academic level" value={display(p.academic_level)} />
        <ProfileField
          label="School marks"
          value={
            p.school_marks == null
              ? "Not provided"
              : `${p.school_marks} / ${display(p.school_marks_max)}`
          }
        />

        <div className="sm:col-span-2 lg:col-span-3">
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Enrolled subjects
            </p>

            {subjects.length ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {subjects.map((subject, index) => (
                  <span
                    key={`${subject}-${index}`}
                    className="rounded-full bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No subjects linked.</p>
            )}
          </div>
        </div>
      </ProfileSection>

      {/* Parent / guardian */}
      <ProfileSection
        title="Parent / guardian information"
        description="Contact details of your parent or guardian"
        icon={<Users className="h-5 w-5" />}
      >
        <ProfileField label="Parent / guardian name" value={display(p.parent_name)} />
        <ProfileField label="Phone number" value={display(p.parent_phone)} />
        <ProfileField label="Alternate phone" value={display(p.parent_alternate_phone)} />
        <ProfileField label="Email address" value={display(p.parent_email)} />
        <ProfileField label="Occupation" value={display(p.parent_occupation)} />
        <ProfileField label="Guardian address" value={display(p.parent_address)} />
      </ProfileSection>

      {/* Previous school */}
      <ProfileSection
        title="School information"
        description="School details recorded during admission"
        icon={<School className="h-5 w-5" />}
      >
        <ProfileField label="Previous school name" value={display(p.school_name)} />
        <ProfileField label="Standard" value={display(p.school_standard)} />
        <ProfileField label="Division" value={display(p.school_division)} />
        <ProfileField label="Weekday school timing" value={display(p.weekday_school_timing)} />
        <ProfileField label="Saturday school timing" value={display(p.saturday_school_timing)} />
      </ProfileSection>

      {/* Reference and additional information */}
      <ProfileSection
        title="Reference & additional information"
        description="Admission reference and other recorded details"
        icon={<UserCheck className="h-5 w-5" />}
      >
        <ProfileField label="Referral source" value={display(p.referral_source)} />
        <ProfileField label="Referred by" value={display(p.reference_name)} />
        <ProfileField label="Reference phone" value={display(p.reference_phone)} />
        <ProfileField label="Reference relation" value={display(p.reference_relation)} />
        <ProfileField
          label="Sibling enrolled"
          value={display(p.has_sibling_enrolled)}
        />
        <ProfileField
          label="Sibling admission ID"
          value={display(p.sibling_student_id)}
        />
      </ProfileSection>

      {/* Fee snapshot */}
      {/* <ProfileSection
        title="Admission fee information"
        description="Fee details recorded in your student admission record"
        icon={<Wallet className="h-5 w-5" />}
      >
        <ProfileField label="Total admission fee" value={formatMoney(totalFee)} />
        <ProfileField label="Fee paid" value={formatMoney(paidFee)} />
        <ProfileField label="Remaining amount" value={formatMoney(pendingFee)} />
        <ProfileField label="Fee status" value={display(p.fee_status)} />
      </ProfileSection> */}
    </main>
  );
}
