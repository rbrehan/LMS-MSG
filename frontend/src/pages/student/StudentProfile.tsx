
import React, { useEffect, useState } from "react";
import { backendClient } from "../../api/backendClient";

export default function StudentProfile() {
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    backendClient.getStudentProfile()
      .then((res) => setProfile(res.data))
      .catch((err) => setError(err.message || "Unable to load profile."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8">Loading profile...</div>;

  if (error) return <div className="p-8 text-red-600">{error}</div>;

  if (!profile) return null;

  const fields = [
    ["Student Name", profile.name],
    ["Student ID", profile.student_id],
    ["Email", profile.email],
    ["Roll Number", profile.roll_no],
    ["Gender", profile.gender],
    ["Address", profile.address],
    ["Admission Date", profile.admission_date],
    ["Date of Birth", profile.date_of_birth]
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-4xl rounded-2xl border bg-white p-7">
        <h1 className="text-2xl font-bold">My Profile</h1>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          {fields.map(([label, value]) => (
            <div key={label}>
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-1 font-medium text-slate-900">
                {value || "Not available"}
              </p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
