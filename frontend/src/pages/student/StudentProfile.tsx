
import React, { useEffect, useMemo, useState } from "react";
import {
  UserRound,
  GraduationCap,
  BookOpen,
  Clock3,
  Phone,
  Mail,
  MapPin,
  CalendarDays,
  School,
  HeartPulse,
  Award,
  Hash,
  ShieldCheck,
  User,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import { backendClient } from "../../api/backendClient";

type Profile = Record<string, any>;

function display(value: any): string {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  return String(value);
}

function ProfileField({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: any;
}) {
  return (
    <div className="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:border-blue-800">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm dark:bg-slate-700 dark:text-blue-400">
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
          {display(value)}
        </p>
      </div>
    </div>
  );
}

function Section({
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  title: string;
  subtitle: string;
  icon: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
          <Icon size={19} />
        </div>

        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:p-5">
        {children}
      </div>
    </section>
  );
}

export default function StudentProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await backendClient.getStudentProfile();

      if (!response?.data) {
        throw new Error("Student profile information is unavailable.");
      }

      setProfile(response.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, []);

  const subjects = useMemo(() => {
    if (!profile?.subject_names) return [];

    if (Array.isArray(profile.subject_names)) {
      return profile.subject_names.filter(Boolean);
    }

    if (typeof profile.subject_names === "string") {
      return profile.subject_names
        .split(",")
        .map((item: string) => item.trim())
        .filter(Boolean);
    }

    return [];
  }, [profile]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-5xl items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
            <UserRound size={24} />
          </div>
          <p className="mt-4 text-sm font-semibold text-slate-600">
            Loading your profile...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl p-5 sm:p-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
          <h2 className="font-bold text-red-700 dark:text-red-300">
            Unable to load profile
          </h2>

          <p className="mt-2 text-sm text-red-600 dark:text-red-400">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void loadProfile()}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
          >
            <RefreshCw size={15} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const fullName = profile.name || "Student";
  const avatar = profile.profile_photo_url;

  const level = String(profile.academic_level || "").toLowerCase();

  const levelStyle =
    level === "high"
      ? "bg-emerald-100 text-emerald-700"
      : level === "medium"
        ? "bg-blue-100 text-blue-700"
        : level === "low"
          ? "bg-amber-100 text-amber-700"
          : "bg-slate-100 text-slate-600";

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-3 py-5 sm:px-6 sm:py-7 lg:px-8">

      {/* Page heading */}
      <div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-600">
          <Sparkles size={15} />
          Student Portal
        </div>

        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          My Profile
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          View your personal, academic and school information.
        </p>
      </div>

      {/* Profile hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 p-5 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -bottom-28 right-24 h-64 w-64 rounded-full bg-white/10" />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/40 bg-white/20 text-3xl font-extrabold shadow-lg sm:h-24 sm:w-24">
            {avatar ? (
              <img
                src={avatar}
                alt={fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              fullName.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="break-words text-xl font-extrabold sm:text-2xl">
                {fullName}
              </h2>

              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 px-3 py-1 text-[10px] font-bold text-emerald-100">
                <ShieldCheck size={13} />
                {profile.status || "Active"}
              </span>
            </div>

            <p className="mt-2 flex items-center gap-2 text-xs text-blue-100 sm:text-sm">
              <Mail size={14} />
              {display(profile.email)}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                ID: {display(profile.student_id)}
              </span>

              <span className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold">
                Roll: {display(profile.roll_no)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Academic highlights */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950/50">
              <School size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                School Standard
              </p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {display(profile.school_standard)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-purple-50 p-3 text-purple-600 dark:bg-purple-950/50">
              <Award size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Academic Level
              </p>
              <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-extrabold ${levelStyle}`}>
                {profile.academic_level || "Not assigned"}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950/50">
              <BookOpen size={20} />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total Subjects
              </p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {subjects.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Personal information */}
      <Section
        title="Personal Information"
        subtitle="Your basic student details"
        icon={User}
      >
        <ProfileField icon={UserRound} label="Full Name" value={profile.name} />
        <ProfileField icon={Hash} label="Student ID" value={profile.student_id} />
        <ProfileField icon={Mail} label="Email Address" value={profile.email} />
        <ProfileField icon={Phone} label="Blood Group" value={profile.blood_group} />
        <ProfileField icon={CalendarDays} label="Date of Birth" value={profile.date_of_birth} />
        <ProfileField icon={User} label="Gender" value={profile.gender} />
        <ProfileField icon={MapPin} label="Address" value={profile.address} />
        <ProfileField icon={CalendarDays} label="Admission Date" value={profile.admission_date} />
        <ProfileField icon={Phone} label="Emergency Contact" value={profile.emergency_contact} />
      </Section>

      {/* Academic information */}
      <Section
        title="Academic Information"
        subtitle="Your school and learning details"
        icon={GraduationCap}
      >
        <ProfileField icon={School} label="School Name" value={profile.school_name} />
        <ProfileField icon={GraduationCap} label="Standard" value={profile.school_standard} />
        <ProfileField icon={Hash} label="Division" value={profile.school_division} />
        <ProfileField icon={Award} label="Academic Level" value={profile.academic_level} />
        <ProfileField icon={Clock3} label="Monday – Friday Timing" value={profile.weekday_school_timing} />
        <ProfileField icon={Clock3} label="Saturday Timing" value={profile.saturday_school_timing} />

        <div className="sm:col-span-2 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex items-center gap-2">
            <BookOpen size={17} className="text-blue-600" />
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Enrolled Subjects
            </p>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {subjects.length ? (
              subjects.map((subject: string, index: number) => (
                <span
                  key={`${subject}-${index}`}
                  className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-300"
                >
                  {subject}
                </span>
              ))
            ) : (
              <p className="text-xs text-slate-400">
                No subjects assigned.
              </p>
            )}
          </div>
        </div>
      </Section>

      {/* Parent / guardian information */}
      <Section
        title="Parent / Guardian Information"
        subtitle="Registered guardian contact details"
        icon={HeartPulse}
      >
        <ProfileField icon={User} label="Parent Name" value={profile.parent_name} />
        <ProfileField icon={Phone} label="Parent Phone" value={profile.parent_phone} />
        <ProfileField icon={Mail} label="Parent Email" value={profile.parent_email} />
      </Section>
    </main>
  );
}
