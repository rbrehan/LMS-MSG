import React, { useEffect, useState } from "react";
import { backendClient } from "../../api/backendClient";

export default function StudentProfile() {
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    backendClient
      .getStudentProfile()
      .then((res) => {
        if (mounted) setProfile(res.data);
      })
      .catch((err) => {
        if (mounted) setError(err?.message || "Unable to load profile.");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="p-6 text-sm text-slate-500 dark:text-slate-400 sm:p-8">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-sm font-medium text-red-600 dark:text-red-400 sm:p-8">
        {error}
      </div>
    );
  }

  if (!profile) return null;

  const fields = [
    ["Student Name", profile.name],
    ["Student ID", profile.student_id],
    ["Email", profile.email],
    ["Roll Number", profile.roll_no],
    ["Gender", profile.gender],
    ["Address", profile.address],
    ["Admission Date", profile.admission_date],
    ["Date of Birth", profile.date_of_birth],
  ];

  return (
    <main className="min-h-screen min-w-0 bg-slate-50 p-4 dark:bg-slate-950 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-4xl rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6 lg:p-7">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          My Profile
        </h1>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:grid-cols-2 sm:gap-5">
          {fields.map(([label, value]) => {
            const isEmailOrId = label === "Email" || label === "Student ID";

            return (
              <div
                key={label}
                className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:dark:bg-transparent"
              >
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {label}
                </p>
                <p
                  className={`mt-1 text-sm font-medium text-slate-900 dark:text-white sm:text-base ${
                    isEmailOrId ? "break-all" : "break-words"
                  }`}
                >
                  {value || "Not available"}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}