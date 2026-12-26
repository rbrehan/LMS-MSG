import React, { useEffect, useRef, useState } from "react";
import { backendClient } from "../../api/backendClient";
import { useApp } from "../../context/AppContext";
import { Button, PageHeader } from "../../components/ui";
import { Wallet } from "lucide-react";

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
      {message}
    </div>
  );
}

function Loading() {
  return (
    <div className="p-6 text-sm text-slate-500 dark:text-slate-400 sm:p-8">
      Loading information...
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 sm:p-8">
      {children}
    </div>
  );
}

function assignmentFor(item: any, student: any) {
  if (item.audience === "students") {
    return Array.isArray(item.studentIds) && item.studentIds.includes(student.id);
  }
  if (item.className && student.className && item.className !== student.className) {
    return false;
  }
  if (item.section && item.section !== "All" && student.section && item.section !== student.section) {
    return false;
  }
  return true;
}

export function StudentAssignmentsPage() {
  const {
    assignments,
    submissions,
    submitAssignment,
    showToast,
  } = useApp();

  const [busyId, setBusyId] = useState<string | null>(null);

  // The backend already returns assignments belonging to this
  // authenticated student. Do not filter them using local student data.
  const mine = assignments;

  const onFile = async (assignmentId: string, file?: File) => {
    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      showToast(
        "PDF only",
        "Upload your answer as a PDF.",
        "warning"
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast(
        "File too large",
        "The maximum PDF size is 10 MB.",
        "warning"
      );
      return;
    }

    setBusyId(assignmentId);

    try {
      await submitAssignment({ assignmentId, file });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Student portal"
        title="My assignments"
        description="View assigned work, download instructions, submit PDFs and track your marks."
      />

      <section className="cms-panel min-w-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap p-4">Sr. no.</th>
                <th className="whitespace-nowrap p-4">Assignment</th>
                <th className="whitespace-nowrap p-4">Subject</th>
                <th className="whitespace-nowrap p-4">Class</th>
                <th className="whitespace-nowrap p-4">Due date</th>
                <th className="whitespace-nowrap p-4">Assignment PDF</th>
                <th className="whitespace-nowrap p-4">Your submission</th>
                <th className="whitespace-nowrap p-4">Marks</th>
                <th className="whitespace-nowrap p-4">Remark</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {mine.map((item: any, index: number) => {
                // Student performance endpoint already scopes submissions
                // to the authenticated student.
                const submission = submissions.find(
                  (sub) => sub.assignmentId === item.id
                );

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap p-4 font-mono text-slate-500 dark:text-slate-400">
                      {index + 1}
                    </td>

                    <td className="p-4 font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </td>

                    <td className="whitespace-nowrap p-4 text-slate-600 dark:text-slate-300">
                      {item.subjectName || "—"}
                    </td>

                    <td className="whitespace-nowrap p-4 text-slate-600 dark:text-slate-300">
                      {item.className || "—"}
                    </td>

                    <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                      {item.dueDate || "—"}
                    </td>

                    <td className="whitespace-nowrap p-4">
                      {item.assignmentFileUrl ? (
                        <a
                          className="font-semibold text-blue-700 hover:underline dark:text-blue-400"
                          href={item.assignmentFileUrl}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Download PDF
                        </a>
                      ) : (
                        <span className="text-slate-400">
                          Not attached
                        </span>
                      )}
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {submission?.fileData ? (
                          <a
                            href={submission.fileData}
                            target="_blank"
                            rel="noreferrer"
                            className="break-all font-semibold text-blue-700 hover:underline dark:text-blue-400"
                          >
                            {submission.fileName || "View PDF"}
                          </a>
                        ) : (
                          <span className="whitespace-nowrap text-slate-400">
                            Not submitted
                          </span>
                        )}

                        {submission?.marks == null && (
                          <label className="inline-flex shrink-0 cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 font-bold text-white transition hover:bg-blue-700">
                            {busyId === item.id
                              ? "Uploading…"
                              : submission
                                ? "Replace"
                                : "Upload PDF"}

                            <input
                              type="file"
                              accept="application/pdf,.pdf"
                              className="hidden"
                              disabled={busyId === item.id}
                              onChange={(e) => {
                                void onFile(
                                  item.id,
                                  e.target.files?.[0]
                                );
                                e.target.value = "";
                              }}
                            />
                          </label>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap p-4 font-semibold text-slate-800 dark:text-slate-100">
                      {submission?.marks == null
                        ? submission
                          ? "Pending"
                          : `— / ${item.maxMarks}`
                        : `${submission.marks} / ${item.maxMarks}`}
                    </td>

                    <td className="p-4 text-slate-600 dark:text-slate-300">
                      <span className="break-words">
                        {submission?.feedback ||
                          (submission ? "Awaiting evaluation" : "—")}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {!mine.length && (
                <tr>
                  <td
                    colSpan={9}
                    className="p-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    No assignments have been assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function StudentQuizzesPage() {
  const {
    quizzes,
    quizAttempts,
    refreshPerformanceData,
    showToast,
  } = useApp();

  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [activeQuestions, setActiveQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [busy, setBusy] = useState(false);

  // Keep the latest context refresh function available to the timer.
  const refreshPerformanceRef = useRef(refreshPerformanceData);
  refreshPerformanceRef.current = refreshPerformanceData;

  // Refresh marks after staff publishes a result, even if the student
  // keeps the Quizze section open.
  useEffect(() => {
    const refresh = () => {
      void refreshPerformanceRef.current();
    };

    const interval = window.setInterval(refresh, 30000);

    window.addEventListener("focus", refresh);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const mine = quizzes;

  useEffect(() => {
    if (!activeSession?.expires_at) return;

    const updateRemaining = () => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(activeSession.expires_at).getTime() - Date.now()) / 1000),
      );
      setRemainingSeconds(remaining);
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession]);

  const startQuiz = async (quizId: string) => {
    setBusy(true);
    try {
      const response = await backendClient.startPerformanceQuiz(quizId);
      setActiveQuizId(quizId);
      setActiveSession(response.data.session);
      setActiveQuestions(response.data.questions || []);
      setAnswers({});
    } catch (error) {
      showToast(
        "Cannot start quiz",
        error instanceof Error ? error.message : "The quiz could not be started.",
        "warning",
      );
    } finally {
      setBusy(false);
    }
  };

  const finishQuiz = async () => {
    if (!activeQuizId || busy) return;

    if (remainingSeconds <= 0) {
      showToast("Time is over", "Your quiz session has expired.", "warning");
      return;
    }

    setBusy(true);
    try {
      await backendClient.submitPerformanceQuiz(activeQuizId, answers);
      setActiveQuizId(null);
      setActiveSession(null);
      setActiveQuestions([]);
      setAnswers({});
      await refreshPerformanceData();
      showToast("Quiz submitted", "Your answers were submitted. Marks will appear after publication.", "success");
    } catch (error) {
      showToast(
        "Submission failed",
        error instanceof Error ? error.message : "Your answers could not be submitted.",
        "warning",
      );
    } finally {
      setBusy(false);
    }
  };

  if (activeQuizId) {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    return (
      <div className="min-w-0 space-y-4 sm:space-y-5">
        <PageHeader
          eyebrow="Student portal"
          title="Attempt quiz"
          description="Your answers are submitted to the school server."
        />

        <div className="cms-panel flex items-center justify-between gap-3 p-4">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            Time remaining
          </p>
          <p
            className={`text-lg font-extrabold tabular-nums ${remainingSeconds < 60
                ? "text-rose-600 dark:text-rose-400"
                : "text-blue-700 dark:text-blue-400"
              }`}
          >
            {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
          </p>
        </div>

        {activeQuestions.map((question, index) => (
          <article
            key={question.id}
            className="cms-panel min-w-0 overflow-hidden"
          >
            <div className="border-b border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900 sm:px-5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700 dark:text-blue-400">
                Question {index + 1} · {question.marks ?? 1} marks
              </p>
            </div>

            <div className="space-y-4 p-4 sm:p-5">
              <h3 className="break-words text-sm font-semibold leading-6 text-slate-900 dark:text-white">
                {question.question_text}
              </h3>

              <div className="grid gap-2">
                {(question.options || []).map(
                  (option: string, optionIndex: number) => (
                    <label
                      key={`${question.id}-${optionIndex}`}
                      className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${answers[question.id] === optionIndex
                          ? "border-blue-500 bg-blue-50 dark:bg-blue-950/50"
                          : "border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600"
                        }`}
                    >
                      <input
                        type="radio"
                        className="mt-0.5 shrink-0"
                        name={`question-${question.id}`}
                        checked={answers[question.id] === optionIndex}
                        onChange={() =>
                          setAnswers((previous) => ({
                            ...previous,
                            [question.id]: optionIndex,
                          }))
                        }
                      />

                      <span className="min-w-0 break-words leading-5 text-slate-800 dark:text-slate-200">
                        {option}
                      </span>
                    </label>
                  )
                )}
              </div>
            </div>
          </article>
        ))}

        <Button
          onClick={() => void finishQuiz()}
          disabled={busy || remainingSeconds <= 0}
          className="w-full sm:w-auto"
        >
          {busy ? "Submitting…" : "Submit quiz"}
        </Button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Student portal"
        title="Quizzes"
        description="Start an available quiz. Each quiz can be submitted only once."
      />

      <section className="cms-panel min-w-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap p-4">Sr. No.</th>
                <th className="whitespace-nowrap p-4">Quiz</th>
                <th className="whitespace-nowrap p-4">Subject</th>
                <th className="whitespace-nowrap p-4">Questions</th>
                <th className="whitespace-nowrap p-4">Marks</th>
                <th className="whitespace-nowrap p-4">Duration</th>
                <th className="whitespace-nowrap p-4">Availability</th>
                <th className="whitespace-nowrap p-4">Result / Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {mine.map((quiz: any, index: number) => {
                // The student performance API already returns attempts belonging
                // exclusively to the authenticated student.
                const attempt = quizAttempts.find(
                  (item) => item.quizId === quiz.id
                );

                const now = Date.now();
                const starts = new Date(quiz.start_time).getTime();
                const ends = new Date(quiz.end_time).getTime();
                const available = now >= starts && now <= ends;
                const status = attempt
                  ? attempt.published === true
                    ? "Result published"
                    : "Submitted"
                  : now < starts
                    ? "Upcoming"
                    : now > ends
                      ? "Closed"
                      : "Available";
                const obtainedMarks = Number(attempt?.score ?? 0);

                const totalMarks = Number(
                  attempt?.total_marks ?? quiz.total_marks ?? 0
                );
                return (
                  <tr
                    key={quiz.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    {/* Serial number */}
                    <td className="whitespace-nowrap p-4 font-semibold text-slate-700 dark:text-slate-200">
                      {index + 1}
                    </td>
                    {/* Quiz title */}
                    <td className="p-4 font-semibold text-slate-900 dark:text-white">
                      {quiz.title}
                    </td>
                    {/* Subject */}
                    <td className="whitespace-nowrap p-4 text-slate-600 dark:text-slate-300">
                      {quiz.subjectName || "—"}
                    </td>
                    {/* Number of questions */}
                    <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                      {quiz.questions?.length || 0}
                    </td>
                    {/* Obtained / Total marks */}
                    <td className="whitespace-nowrap p-4">
                      {attempt?.published === true ? (
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {obtainedMarks} / {totalMarks}
                        </span>
                      ) : attempt ? (
                        <span className="font-medium text-amber-600 dark:text-amber-400">
                          Awaiting publication
                        </span>
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">
                          — / {Number(quiz.total_marks || 0)}
                        </span>
                      )}
                    </td>
                    {/* Duration */}
                    <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                      {quiz.duration_minutes} min
                    </td>
                    {/* Availability */}
                    <td className="p-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 font-semibold ${attempt
                            ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            : available
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                      >
                        {status}
                      </span>

                      <p className="mt-1 whitespace-nowrap text-[10px] text-slate-500 dark:text-slate-400">
                        {quiz.start_time
                          ? new Date(quiz.start_time).toLocaleString()
                          : "—"}
                        {" – "}
                        {quiz.end_time
                          ? new Date(quiz.end_time).toLocaleString()
                          : "—"}
                      </p>
                    </td>
                    {/* Result / Action */}
                    <td className="p-4">
                      {attempt ? (
                        <div className="space-y-1">
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            Submitted
                          </span>

                          {attempt.published === true ? (
                            <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                              Result published
                            </p>
                          ) : (
                            <p className="text-amber-600 dark:text-amber-400">
                              Result awaiting publication
                            </p>
                          )}

                          {attempt.published === true && attempt.feedback ? (
                            <p className="max-w-[220px] break-words text-slate-500 dark:text-slate-400">
                              {attempt.feedback}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => void startQuiz(quiz.id)}
                          disabled={!available || busy}
                          className="whitespace-nowrap"
                        >
                          {available
                            ? "Start quiz"
                            : now < starts
                              ? "Not started"
                              : "Closed"}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {!mine.length && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-slate-500 dark:text-slate-400"
                  >
                    No quizzes have been assigned to you yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function StudentFeesPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadFees = async () => {
      try {
        const result = await backendClient.getStudentFees();

        if (active) {
          setData(result.data);
          setError("");
        }
      } catch (e) {
        if (active) {
          setError(
            e instanceof Error
              ? e.message
              : "Unable to load fees."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadFees();

    // Refresh student fee information every 30 seconds.
    const interval = window.setInterval(() => {
      void loadFees();
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  if (!data) return <Empty>No fee information found.</Empty>;

  const {
    summary,
    fees,
    payments,
    installments = []
  } = data;

  function printReceipt(payment: any) {
    const content = `
      <html><head><title>Fee Receipt</title>
      <style>body{font-family:Arial;padding:40px;color:#172033}h1{text-align:center}
      .line{border-bottom:1px solid #ddd;padding:12px 0;display:flex;justify-content:space-between}
      </style></head><body>
      <h1>Fee Payment Receipt</h1>
      <p>Receipt No: ${payment.receipt_no || payment.id}</p>
      <div class="line"><span>Date</span><b>${payment.date}</b></div>
      <div class="line">
        <span>Installment</span>
        <b>${payment.installment_name || "General Fee"}</b>
      </div>
      <div class="line"><span>Amount</span><b>₹${Number(payment.amount).toLocaleString("en-IN")}</b></div>
      <div class="line"><span>Mode</span><b>${payment.mode || "—"}</b></div>
      <div class="line"><span>Status</span><b>${payment.status || "—"}</b></div>
      </body></html>`;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(content);
    win.document.close();
    win.print();
  }

  const stats = [
    ["Total fees", summary.totalDue],
    ["Paid", summary.paid],
    ["Pending", summary.pending],
  ];

  return (
    <div className="min-w-0 space-y-4 sm:space-y-5">
      <PageHeader
        eyebrow="Student portal"
        title="My fees"
        description="View your fee balance, payment history and available receipts."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {stats.map(([label, value]) => (
          <div
            key={String(label)}
            className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5"
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {label}
            </p>
            <p className="mt-2 truncate text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              ₹{Number(value).toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5">
          <h2 className="font-bold text-slate-900 dark:text-white">
            Fee details
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap p-4">Class</th>
                <th className="whitespace-nowrap p-4">Total Fee</th>
                <th className="whitespace-nowrap p-4">Paid</th>
                <th className="whitespace-nowrap p-4">Pending</th>
                <th className="whitespace-nowrap p-4">Due Date</th>
                <th className="whitespace-nowrap p-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {fees.map((fee: any) => {
                const status = fee.calculated_status || fee.status || "Pending";

                return (
                  <tr
                    key={fee.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                      {fee.class_name || "—"}
                    </td>

                    <td className="whitespace-nowrap p-4 font-bold text-slate-900 dark:text-white">
                      ₹{Number(fee.total_due || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="whitespace-nowrap p-4 font-bold text-emerald-600 dark:text-emerald-400">
                      ₹{Number(fee.paid_amount || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="whitespace-nowrap p-4 font-bold text-rose-600 dark:text-rose-400">
                      ₹
                      {Number(
                        fee.balance ?? fee.total_due ?? 0
                      ).toLocaleString("en-IN")}
                    </td>

                    <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                      {fee.due_date || "—"}
                    </td>

                    <td className="whitespace-nowrap p-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${status === "Paid"
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : status === "Partial"
                              ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                              : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                          }`}
                      >
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!fees.length && (
                <tr>
                  <td
                    colSpan={6}
                    className="p-6 text-center text-slate-500 dark:text-slate-400"
                  >
                    No fee records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5">
          <h2 className="font-bold text-slate-900 dark:text-white">
            My installment schedule
          </h2>

          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            View your scheduled fee payments and outstanding balances.
          </p>
        </div>

        {installments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="whitespace-nowrap p-4">Installment</th>
                  <th className="whitespace-nowrap p-4">Due Date</th>
                  <th className="whitespace-nowrap p-4">Amount</th>
                  <th className="whitespace-nowrap p-4">Paid</th>
                  <th className="whitespace-nowrap p-4">Balance</th>
                  <th className="whitespace-nowrap p-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {installments.map((item: any) => {
                  const status =
                    item.calculated_status ||
                    item.status ||
                    "Pending";

                  const statusClass =
                    status === "Paid"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                      : status === "Partial"
                        ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        : status === "Overdue"
                          ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300";

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="whitespace-nowrap p-4 font-semibold text-slate-900 dark:text-white">
                        {item.installment_name}
                      </td>

                      <td className="whitespace-nowrap p-4 text-slate-600 dark:text-slate-300">
                        {item.due_date || "—"}
                      </td>

                      <td className="whitespace-nowrap p-4 font-semibold">
                        ₹{Number(item.amount || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="whitespace-nowrap p-4 font-bold text-emerald-600 dark:text-emerald-400">
                        ₹{Number(item.paid_amount || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="whitespace-nowrap p-4 font-bold text-rose-600 dark:text-rose-400">
                        ₹{Number(item.balance || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="whitespace-nowrap p-4">
                        <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold ${statusClass}`}>
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center">
            <Wallet className="mx-auto mb-3 text-slate-400" size={28} />

            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No installment schedule available
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Your institution has not created an installment structure for your fees yet.
            </p>
          </div>
        )}
      </section>

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5">
          <Wallet size={19} className="shrink-0 text-blue-600 dark:text-blue-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">
            Payment history and receipts
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap p-4">Receipt number</th>
                <th className="whitespace-nowrap p-4">Installment</th>
                <th className="whitespace-nowrap p-4">Date</th>
                <th className="whitespace-nowrap p-4">Amount</th>
                <th className="whitespace-nowrap p-4">Mode</th>
                <th className="whitespace-nowrap p-4">Status</th>
                <th className="whitespace-nowrap p-4">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {payments.map((payment: any) => (
                <tr
                  key={payment.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="whitespace-nowrap p-4 font-semibold text-slate-900 dark:text-white">
                    {payment.receipt_no || "—"}
                  </td>
                  <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                    {payment.installment_name || "General Fee"}
                  </td>
                  <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                    {payment.date}
                  </td>
                  <td className="whitespace-nowrap p-4 font-bold text-slate-900 dark:text-white">
                    ₹{Number(payment.amount).toLocaleString("en-IN")}
                  </td>
                  <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                    {payment.mode || "—"}
                  </td>
                  <td className="whitespace-nowrap p-4 text-slate-700 dark:text-slate-200">
                    {payment.status || "—"}
                  </td>
                  <td className="whitespace-nowrap p-4">
                    <button
                      type="button"
                      onClick={() => printReceipt(payment)}
                      className="cursor-pointer font-bold text-blue-700 hover:underline dark:text-blue-400"
                    >
                      Print receipt
                    </button>
                  </td>
                </tr>
              ))}
              {!payments.length && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500 dark:text-slate-400">
                    No payments found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}