
import React, { useEffect, useState } from "react";
import { backendClient } from "../../api/backendClient";

export default function StudentResults() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    backendClient.getStudentPortalResults()
      .then((res) => setResults(res.data))
      .catch((err) => setError(err.message || "Unable to load results."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8">Loading results...</div>;

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">
        <h1 className="text-2xl font-bold">My Exam Results</h1>

        {error && <p className="mt-4 text-red-600">{error}</p>}

        <div className="mt-6 space-y-3">
          {results.map((result) => (
            <div key={result.id} className="rounded-xl border bg-white p-5">
              <h2 className="font-bold">
                {result.exams?.title || "Examination"}
              </h2>

              <div className="mt-3 flex flex-wrap gap-6 text-sm text-slate-600">
                <p>Marks: {result.marks_obtained}</p>
                <p>Total: {result.exams?.total_marks ?? "-"}</p>
                <p>Date: {result.exams?.exam_date ?? "-"}</p>
              </div>

              {result.remarks && (
                <p className="mt-3 text-sm text-slate-500">
                  Remarks: {result.remarks}
                </p>
              )}
            </div>
          ))}

          {!results.length && !error && (
            <p className="rounded-xl bg-white p-6 text-slate-500">
              No published results available.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
