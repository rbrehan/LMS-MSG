import React, { useEffect, useMemo, useState } from "react";
import { backendClient } from "../../api/backendClient";
import { useApp } from "../../context/AppContext";
import { Button, PageHeader } from "../../components/ui";
import { Wallet } from "lucide-react";

function ErrorMessage({ message }: { message: string }) {
  return <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{message}</div>;
}

function Loading() {
  return <div className="p-8 text-sm text-slate-500">Loading information...</div>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{children}</div>;
}

function useMyStudent() {
  const { students, currentUser } = useApp();
  if (!currentUser) return null;
  const email = currentUser.email?.toLowerCase();
  return (
    students.find(
      (s) =>
        s.id === currentUser.id ||
        (email && s.loginEmail?.toLowerCase() === email),
    ) ||
    students[0] ||
    null
  );
}

function MissingProfile() {
  return (
    <div className="cms-panel p-8 text-center text-xs text-slate-500">
      Student profile is not linked to this account.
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
  const student = useMyStudent();
  const {
    assignments,
    submissions,
    submitAssignment,
    showToast,
  } = useApp();

  const [busyId, setBusyId] = useState<string | null>(null);

  if (!student) return <MissingProfile />;

  const mine = assignments.filter((item) =>
    assignmentFor(item, student)
  );

  const onFile = async (assignmentId: string, file?: File) => {
    if (!file) return;

    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      showToast(
        'PDF only',
        'Upload your answer as a PDF.',
        'warning'
      );
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      showToast(
        'File too large',
        'The maximum PDF size is 10 MB.',
        'warning'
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
    <div className="space-y-5">
      <PageHeader
        eyebrow="Student portal"
        title="My assignments"
        description="View assigned work, download instructions, submit PDFs and track your marks."
      />

      <section className="cms-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="p-4">Assignment</th>
                <th className="p-4">Subject</th>
                <th className="p-4">Class / section</th>
                <th className="p-4">Due date</th>
                <th className="p-4">Assignment PDF</th>
                <th className="p-4">Your submission</th>
                <th className="p-4">Marks</th>
                <th className="p-4">Remark</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {mine.map((item: any) => {
                const submission = submissions.find(
                  (sub) =>
                    sub.assignmentId === item.id &&
                    sub.studentId === student.id
                );

                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="p-4 font-semibold text-slate-900">
                      {item.title}
                    </td>

                    <td className="p-4 text-slate-600">
                      {item.subjectName || '—'}
                    </td>

                    <td className="p-4 text-slate-600">
                      {item.className || student.className || '—'}
                      {item.section && item.section !== 'All'
                        ? ` / ${item.section}`
                        : ''}
                    </td>

                    <td className="p-4 whitespace-nowrap">
                      {item.dueDate || '—'}
                    </td>

                    <td className="p-4">
                      {item.assignmentFileUrl ? (
                        <a
                          className="font-semibold text-blue-700 hover:underline"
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
                      {submission?.fileData ? (
                        <a
                          href={submission.fileData}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          {submission.fileName || 'View PDF'}
                        </a>
                      ) : (
                        <span className="text-slate-400">
                          Not submitted
                        </span>
                      )}

                      {submission?.marks == null && (
                        <label className="ml-2 inline-flex cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1.5 font-bold text-white">
                          {busyId === item.id
                            ? 'Uploading…'
                            : submission
                              ? 'Replace'
                              : 'Upload PDF'}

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
                              e.target.value = '';
                            }}
                          />
                        </label>
                      )}
                    </td>

                    <td className="p-4 font-semibold">
                      {submission?.marks == null
                        ? submission
                          ? 'Pending'
                          : `— / ${item.maxMarks}`
                        : `${submission.marks} / ${item.maxMarks}`}
                    </td>

                    <td className="p-4 text-slate-600">
                      {submission?.feedback ||
                        (submission ? 'Awaiting evaluation' : '—')}
                    </td>
                  </tr>
                );
              })}

              {!mine.length && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-8 text-center text-slate-500"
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
  const student = useMyStudent();
  const { quizzes, quizAttempts, refreshPerformanceData, showToast } = useApp();

  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<any>(null);
  const [activeQuestions, setActiveQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [busy, setBusy] = useState(false);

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

  const mine = useMemo(() => quizzes, [quizzes]);

  if (!student) return <MissingProfile />;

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
        'Cannot start quiz',
        error instanceof Error ? error.message : 'The quiz could not be started.',
        'warning',
      );
    } finally {
      setBusy(false);
    }
  };

  const finishQuiz = async () => {
    if (!activeQuizId || busy) return;

    if (remainingSeconds <= 0) {
      showToast('Time is over', 'Your quiz session has expired.', 'warning');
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
      showToast('Quiz submitted', 'Your answers were submitted. Marks will appear after publication.', 'success');
    } catch (error) {
      showToast(
        'Submission failed',
        error instanceof Error ? error.message : 'Your answers could not be submitted.',
        'warning',
      );
    } finally {
      setBusy(false);
    }
  };

  if (activeQuizId) {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Student portal" title="Attempt quiz" description="Your answers are submitted to the school server." />

        <div className="cms-panel flex items-center justify-between gap-3 p-4">
          <p className="text-xs font-bold text-slate-700">Time remaining</p>
          <p className={`text-lg font-extrabold tabular-nums ${remainingSeconds < 60 ? 'text-rose-600' : 'text-blue-700'}`}>
            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
          </p>
        </div>

        {activeQuestions.map((question, index) => (
          <article
            key={question.id}
            className="cms-panel overflow-hidden"
          >
            <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-blue-700">
                Question {index + 1} · {question.marks ?? 1} marks
              </p>
            </div>

            <div className="space-y-4 p-5">
              <h3 className="text-sm font-semibold leading-6 text-slate-900">
                {question.question_text}
              </h3>

              <div className="grid gap-2">
                {(question.options || []).map(
                  (option: string, optionIndex: number) => (
                    <label
                      key={`${question.id}-${optionIndex}`}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition ${
                        answers[question.id] === optionIndex
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="radio"
                        className="mt-0.5"
                        name={`question-${question.id}`}
                        checked={answers[question.id] === optionIndex}
                        onChange={() =>
                          setAnswers((previous) => ({
                            ...previous,
                            [question.id]: optionIndex,
                          }))
                        }
                      />

                      <span className="min-w-0 break-words leading-5">
                        {option}
                      </span>
                    </label>
                  )
                )}
              </div>
            </div>
          </article>
        ))}

        <Button onClick={() => void finishQuiz()} disabled={busy || remainingSeconds <= 0}>
          {busy ? 'Submitting…' : 'Submit quiz'}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Student portal"
        title="Quizzes"
        description="Start an available quiz. Each quiz can be submitted only once."
      />

      <section className="cms-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="p-4">Quiz</th>
                <th className="p-4">Subject</th>
                <th className="p-4">Questions</th>
                <th className="p-4">Marks</th>
                <th className="p-4">Duration</th>
                <th className="p-4">Availability</th>
                <th className="p-4">Result / action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {mine.map((quiz: any) => {
                const attempt = quizAttempts.find(
                  (item) =>
                    item.quizId === quiz.id &&
                    item.studentId === student.id
                );

                const now = Date.now();
                const starts = new Date(quiz.start_time).getTime();
                const ends = new Date(quiz.end_time).getTime();

                const available = now >= starts && now <= ends;

                const status = attempt
                  ? 'Attempted'
                  : now < starts
                    ? 'Upcoming'
                    : now > ends
                      ? 'Closed'
                      : 'Available';

                return (
                  <tr
                    key={quiz.id}
                    className="hover:bg-slate-50/70"
                  >
                    <td className="p-4 font-semibold text-slate-900">
                      {quiz.title}
                    </td>

                    <td className="p-4 text-slate-600">
                      {quiz.subjectName || '—'}
                    </td>

                    <td className="p-4">
                      {quiz.questions?.length || 0}
                    </td>

                    <td className="p-4">
                      {quiz.total_marks ?? '—'}
                    </td>

                    <td className="p-4">
                      {quiz.duration_minutes} min
                    </td>

                    <td className="p-4">
                      <span
                        className={`rounded-full px-2.5 py-1 font-semibold ${
                          attempt
                            ? 'bg-slate-100 text-slate-600'
                            : available
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {status}
                      </span>

                      <p className="mt-1 text-[10px] text-slate-500">
                        {quiz.start_time
                          ? new Date(quiz.start_time).toLocaleString()
                          : '—'}
                        {' – '}
                        {quiz.end_time
                          ? new Date(quiz.end_time).toLocaleString()
                          : '—'}
                      </p>
                    </td>

                    <td className="p-4">
                      {attempt ? (
                        <div className="space-y-1">
                          <span className="font-semibold text-slate-600">
                            Submitted
                          </span>

                          <p className="text-slate-500">
                            {attempt.published
                              ? `Marks: ${attempt.score}/${attempt.total_marks ?? quiz.total_marks}`
                              : 'Result awaiting publication'}
                          </p>

                          {attempt.feedback ? (
                            <p className="text-slate-500">
                              {attempt.feedback}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => void startQuiz(quiz.id)}
                          disabled={!available || busy}
                        >
                          {available
                            ? 'Start quiz'
                            : now < starts
                              ? 'Not started'
                              : 'Closed'}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {!mine.length && (
                <tr>
                  <td
                    colSpan={7}
                    className="p-8 text-center text-slate-500"
                  >
                    No published quizzes are available for your class.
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
    backendClient.getStudentFees()
      .then((result) => setData(result.data))
      .catch((e) => setError(e instanceof Error ? e.message : "Unable to load fees."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading />;
  if (error) return <ErrorMessage message={error} />;
  if (!data) return <Empty>No fee information found.</Empty>;

  const { summary, fees, payments } = data;

  function printReceipt(payment: any) {
    const content = `
      <html><head><title>Fee Receipt</title>
      <style>body{font-family:Arial;padding:40px;color:#172033}h1{text-align:center}
      .line{border-bottom:1px solid #ddd;padding:12px 0;display:flex;justify-content:space-between}
      </style></head><body>
      <h1>Fee Payment Receipt</h1>
      <p>Receipt No: ${payment.receipt_no || payment.id}</p>
      <div class="line"><span>Date</span><b>${payment.date}</b></div>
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
    ["Pending", summary.pending]
  ];

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Student portal" title="My fees" description="View your fee balance, payment history and available receipts." />
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-semibold text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-extrabold text-slate-900">₹{Number(value).toLocaleString("en-IN")}</p>
          </div>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b p-5"><h2 className="font-bold text-slate-900">Fee details</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="p-4">Class</th>
                <th className="p-4">Total Fee</th>
                <th className="p-4">Paid</th>
                <th className="p-4">Pending</th>
                <th className="p-4">Due Date</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {fees.map((fee: any) => {
                const status = fee.calculated_status || fee.status || "Pending";

                return (
                  <tr key={fee.id} className="border-t hover:bg-slate-50">
                    <td className="p-4">{fee.class_name || "—"}</td>

                    <td className="p-4 font-bold">
                      ₹{Number(fee.total_due || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="p-4 font-bold text-emerald-600">
                      ₹{Number(fee.paid_amount || 0).toLocaleString("en-IN")}
                    </td>

                    <td className="p-4 font-bold text-rose-600">
                      ₹{Number(fee.balance ?? fee.total_due ?? 0).toLocaleString("en-IN")}
                    </td>

                    <td className="p-4">{fee.due_date || "—"}</td>

                    <td className="p-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                        status === "Paid"
                          ? "bg-emerald-100 text-emerald-700"
                          : status === "Partial"
                            ? "bg-amber-100 text-amber-700"
                            : "bg-rose-100 text-rose-700"
                      }`}>
                        {status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {!fees.length && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-500">
                    No fee records available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b p-5"><Wallet size={19} className="text-blue-600" /><h2 className="font-bold text-slate-900">Payment history and receipts</h2></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr><th className="p-4">Receipt number</th><th className="p-4">Date</th><th className="p-4">Amount</th><th className="p-4">Mode</th><th className="p-4">Status</th><th className="p-4">Receipt</th></tr>
            </thead>
            <tbody>
              {payments.map((payment: any) => (
                <tr key={payment.id} className="border-t">
                  <td className="p-4 font-semibold">{payment.receipt_no || "—"}</td>
                  <td className="p-4">{payment.date}</td>
                  <td className="p-4 font-bold">₹{Number(payment.amount).toLocaleString("en-IN")}</td>
                  <td className="p-4">{payment.mode || "—"}</td>
                  <td className="p-4">{payment.status || "—"}</td>
                  <td className="p-4"><button onClick={() => printReceipt(payment)} className="font-bold text-blue-700 hover:underline">Print receipt</button></td>
                </tr>
              ))}
              {!payments.length && <tr><td colSpan={6} className="p-6 text-center text-slate-500">No payments found.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}