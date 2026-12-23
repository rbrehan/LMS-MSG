import React, { useEffect, useState } from "react";
import { backendClient } from "../../api/backendClient";

export default function StudentResults() {
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;

    backendClient
      .getStudentPortalResults()
      .then((res) => {
        if (mounted) setResults(res.data || []);
      })
      .catch((err) => {
        if (mounted) setError(err?.message || "Unable to load results.");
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
        Loading results...
      </div>
    );
  }

  return (
    <main className="min-h-screen min-w-0 bg-slate-50 p-4 dark:bg-slate-950 sm:p-6 lg:p-8">
      <div className="mx-auto w-full max-w-6xl min-w-0">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          My Exam Results
        </h1>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-600 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="mt-5 space-y-3 sm:mt-6">
          {results.map((result) => (
            <article
              key={result.id}
              className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5"
            >
              <h2 className="break-words text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                {result.exams?.title || "Examination"}
              </h2>

              <div className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-600 dark:text-slate-300 sm:grid-cols-3 sm:gap-4 sm:text-sm">
                <p className="min-w-0">
                  <span className="text-slate-400 dark:text-slate-500">Marks:</span>{" "}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {result.marks_obtained}
                  </span>
                </p>
                <p className="min-w-0">
                  <span className="text-slate-400 dark:text-slate-500">Total:</span>{" "}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {result.exams?.total_marks ?? "-"}
                  </span>
                </p>
                <p className="min-w-0">
                  <span className="text-slate-400 dark:text-slate-500">Date:</span>{" "}
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {result.exams?.exam_date ?? "-"}
                  </span>
                </p>
              </div>

              {result.remarks && (
                <p className="mt-3 break-words text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                  Remarks: {result.remarks}
                </p>
              )}
            </article>
          ))}

          {!results.length && !error && (
            <p className="rounded-xl border border-slate-200 bg-white p-5 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:p-6">
              No published results available.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}