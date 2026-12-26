
import { supabaseAdmin } from "../../config/supabase";

const STUDENT_COLUMNS = `
  id,
  account_id,
  student_id,
  name,
  email,
  roll_no,
  gender,
  address,
  class_id,
  batch_id,
  parent_id,
  profile_photo_url,
  status,
  admission_date,
  date_of_birth,
  school_name,
  school_standard,
  school_division,
  weekday_school_timing,
  saturday_school_timing,
  academic_level,
  subject_names,
  blood_group,
  emergency_contact,
  total_fee,
  paid_fee,
  fee_status,
  attendance_rate,
  referral_source,
  reference_name,
  reference_phone,
  reference_relation,
  has_sibling_enrolled,
  sibling_student_id,
  school_marks,
  school_marks_max,
  admission_category
`;

async function getStudentIdentity(
  authUserId: string,
  accountId: string
) {
  let student: any = null;

  const { data, error } = await supabaseAdmin
    .from("student_auth_links")
    .select(`
      student_id,
      students!student_auth_links_student_id_fkey!inner (
        ${STUDENT_COLUMNS}
      )
    `)
    .eq("auth_user_id", authUserId)
    .eq("account_id", accountId)
    .maybeSingle();

  if (error) {
    // Fallback when the explicit relationship name differs.
    const { data: link, error: linkError } = await supabaseAdmin
      .from("student_auth_links")
      .select("student_id")
      .eq("auth_user_id", authUserId)
      .eq("account_id", accountId)
      .maybeSingle();

    if (linkError) throw linkError;

    if (!link?.student_id) {
      throw new Error("Student account is not linked to a student.");
    }

    const { data: byId, error: byIdError } = await supabaseAdmin
      .from("students")
      .select(STUDENT_COLUMNS)
      .eq("id", link.student_id)
      .eq("account_id", accountId)
      .maybeSingle();

    if (byIdError) throw byIdError;

    student = byId;
  } else {
    if (!data) {
      throw new Error("Student account is not linked to a student.");
    }

    student = Array.isArray(data.students)
      ? data.students[0]
      : data.students;
  }

  if (!student || student.account_id !== accountId) {
    throw new Error("Student institution mismatch.");
  }

  if (String(student.status).toLowerCase() !== "active") {
    throw new Error("Student account is inactive.");
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("is_active, role")
    .eq("id", authUserId)
    .eq("account_id", accountId)
    .single();

  if (profileError) throw profileError;

  if (!profile.is_active || profile.role !== "student") {
    throw new Error("Student access is disabled.");
  }

  // Parent information is stored in the parents table,
  // not directly in the students table.
  let parent = null;

  if (student.parent_id) {
    const { data: parentData, error: parentError } = await supabaseAdmin
      .from("parents")
      .select("id, name, email, phone, alternate_phone, occupation, address")
      .eq("id", student.parent_id)
      .eq("account_id", accountId)
      .maybeSingle();

    if (parentError) throw parentError;

    parent = parentData;
  }

  // Resolve the student's class.
  let className = "";

  if (student.class_id) {
    const { data: classRow, error: classError } = await supabaseAdmin
      .from("classes")
      .select("id, name")
      .eq("id", student.class_id)
      .eq("account_id", accountId)
      .maybeSingle();

    if (classError) throw classError;

    className = classRow?.name || "";
  }

  // Resolve the student's batch.
  let batchName = "";

  if (student.batch_id) {
    const { data: batchRow, error: batchError } = await supabaseAdmin
      .from("batches")
      .select("id, name")
      .eq("id", student.batch_id)
      .eq("account_id", accountId)
      .maybeSingle();

    if (batchError) throw batchError;

    batchName = batchRow?.name || "";
  }

  // Resolve the subjects actually linked to this student.
  const { data: subjectLinks, error: subjectLinksError } =
    await supabaseAdmin
      .from("student_subjects")
      .select("subject_id")
      .eq("account_id", accountId)
      .eq("student_id", student.id);

  if (subjectLinksError) throw subjectLinksError;

  const subjectIds = (subjectLinks || []).map(
    (item: any) => item.subject_id
  );

  let enrolledSubjects: string[] = [];

  if (subjectIds.length) {
    const { data: subjectRows, error: subjectsError } =
      await supabaseAdmin
        .from("subjects")
        .select("id, name")
        .eq("account_id", accountId)
        .in("id", subjectIds);

    if (subjectsError) throw subjectsError;

    enrolledSubjects = (subjectRows || []).map(
      (item: any) => item.name
    );
  }

  // Older records may have subject names without student_subjects links.
  if (
    !enrolledSubjects.length &&
    Array.isArray(student.subject_names)
  ) {
    enrolledSubjects = student.subject_names;
  }

  // Convert the stored photo path into a usable URL.
  let profilePhotoUrl = student.profile_photo_url || "";

  if (
    profilePhotoUrl &&
    !/^https?:\/\//i.test(profilePhotoUrl)
  ) {
    const { data: signedPhoto, error: photoError } =
      await supabaseAdmin.storage
        .from("student-photos")
        .createSignedUrl(profilePhotoUrl, 60 * 60);

    if (photoError) {
      console.error("Student profile photo:", photoError.message);
      profilePhotoUrl = "";
    } else {
      profilePhotoUrl = signedPhoto?.signedUrl || "";
    }
  }

  // Preserve the existing student response structure while
  // exposing parent details expected by the student frontend.
  return {
    ...student,

    // Resolved academic information.
    class_name: className,
    batch_name: batchName,
    subject_ids: subjectIds,
    enrolled_subjects: enrolledSubjects,

    // Usable profile image URL.
    profile_photo_url: profilePhotoUrl,
    avatar: profilePhotoUrl,

    // Parent / guardian information.
    parent_name: parent?.name || "",
    parent_phone: parent?.phone || "",
    parent_email: parent?.email || "",
    parent_alternate_phone: parent?.alternate_phone || "",
    parent_occupation: parent?.occupation || "",
    parent_address: parent?.address || ""
  };
}

async function getPortalStudent(
  authUserId: string,
  accountId: string
) {
  return getStudentIdentity(authUserId, accountId);
}

export async function getStudentDashboard(
  authUserId: string,
  accountId: string
) {
  const student = await getStudentIdentity(authUserId, accountId);

  const [attendanceResult, resultsResult, submissionsResult] =
    await Promise.all([
      supabaseAdmin
        .from("attendance")
        .select("*")
        .eq("account_id", accountId)
        .eq("student_id", student.id)
        .order("attendance_date", { ascending: false })
        .limit(30),

      supabaseAdmin
        .from("exam_results")
        .select(`
          id, exam_id, marks_obtained,
          school_marks, remarks, published, created_at,
          exams!inner(title, exam_date, total_marks, subject_id)
        `)
        .eq("account_id", accountId)
        .eq("student_id", student.id)
        .eq("published", true)
        .order("created_at", { ascending: false }),

      supabaseAdmin
        .from("assessment_submissions")
        .select("id, exam_id, submitted_at, marks_obtained, feedback")
        .eq("account_id", accountId)
        .eq("student_id", student.id)
        .order("submitted_at", { ascending: false })
    ]);

  if (attendanceResult.error) throw attendanceResult.error;
  if (resultsResult.error) throw resultsResult.error;
  if (submissionsResult.error) throw submissionsResult.error;

  const attendance = attendanceResult.data || [];

  const present = attendance.filter(
    (row) => String(row.status || "").toLowerCase() === "present"
  ).length;

  const absent = attendance.filter(
    (row) => String(row.status || "").toLowerCase() === "absent"
  ).length;

  const totalMarked = attendance.length;

  return {
    student,
    summary: {
      attendanceRecords: totalMarked,
      present,
      absent,
      attendancePercentage: totalMarked
        ? Math.round((present / totalMarked) * 100)
        : 0,
      publishedResults: (resultsResult.data || []).length,
      submissions: (submissionsResult.data || []).length
    },
    attendance,
    results: resultsResult.data || [],
    submissions: submissionsResult.data || []
  };
}

export async function getStudentProfile(
  authUserId: string,
  accountId: string
) {
  return getStudentIdentity(authUserId, accountId);
}

export async function getStudentAttendance(
  authUserId: string,
  accountId: string
) {
  const student = await getStudentIdentity(authUserId, accountId);

  const { data, error } = await supabaseAdmin
    .from("attendance")
    .select("*")
    .eq("account_id", accountId)
    .eq("student_id", student.id)
    .order("attendance_date", { ascending: false });

  if (error) throw error;

  return data || [];
}

export async function getStudentResults(
  authUserId: string,
  accountId: string
) {
  const student = await getStudentIdentity(authUserId, accountId);

  const { data, error } = await supabaseAdmin
    .from("exam_results")
    .select(`
      *,
      exams(title, exam_date, total_marks, subject_id)
    `)
    .eq("account_id", accountId)
    .eq("student_id", student.id)
    .eq("published", true)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

export async function getStudentSubmissions(
  authUserId: string,
  accountId: string
) {
  const student = await getStudentIdentity(authUserId, accountId);

  const { data, error } = await supabaseAdmin
    .from("assessment_submissions")
    .select(`
      id, exam_id, answer_text, answer_file_url,
      submitted_at, marks_obtained, feedback,
      exams(title, exam_date, total_marks)
    `)
    .eq("account_id", accountId)
    .eq("student_id", student.id)
    .order("submitted_at", { ascending: false });

  if (error) throw error;

  return data || [];
}

export async function getStudentAssignments(
  userId: string,
  accountId: string
) {
  const student = await getPortalStudent(userId, accountId);

  const { data, error } = await supabaseAdmin
    .from("exams")
    .select(`
      id, title, subject_id, class_id, exam_date,
      total_marks, paper_url, assessment_pdf_url,
      instructions, duration_minutes,
      subjects(name)
    `)
    .eq("account_id", accountId)
    .eq("class_id", student.class_id)
    .order("exam_date", { ascending: true });

  if (error) throw error;

  const assignments = (data || []).filter(
    (item: any) => item.assessment_pdf_url || item.paper_url
  );

  const { data: submissions, error: submissionError } = await supabaseAdmin
    .from("assessment_submissions")
    .select(`
      id, exam_id, answer_file_url, submitted_at,
      marks_obtained, feedback
    `)
    .eq("account_id", accountId)
    .eq("student_id", student.id);

  if (submissionError) throw submissionError;

  return Promise.all(
    assignments.map(async (assignment: any) => {
      const matched = (submissions || []).find(
        (item) => item.exam_id === assignment.id
      );

      let submission = matched ? { ...matched } : null;

      if (submission?.answer_file_url) {
        const value = String(submission.answer_file_url);
        if (!/^https?:\/\//i.test(value)) {
          const { data: signed, error: signedError } =
            await supabaseAdmin.storage
              .from("student-submissions")
              .createSignedUrl(value, 3600);

          if (signedError) throw signedError;

          if (signed?.signedUrl) {
            submission.answer_file_url = signed.signedUrl;
          }
        }
      }

      return {
        ...assignment,
        subject_name: assignment.subjects?.name || "General",
        submission
      };
    })
  );
}

export async function submitStudentAssignment(
  userId: string,
  accountId: string,
  examId: string,
  fileName: string,
  base64: string
) {
  const student = await getPortalStudent(userId, accountId);

  const { data: exam, error: examError } = await supabaseAdmin
    .from("exams")
    .select("id, class_id, total_marks, exam_date")
    .eq("id", examId)
    .eq("account_id", accountId)
    .single();

  if (examError || !exam) throw new Error("Assignment not found.");
  if (exam.class_id !== student.class_id) {
    throw new Error("This assignment is not assigned to your class.");
  }

  const { data: existing, error: existingError } = await supabaseAdmin
    .from("assessment_submissions")
    .select("id, marks_obtained")
    .eq("account_id", accountId)
    .eq("student_id", student.id)
    .eq("exam_id", examId)
    .maybeSingle();

  if (existingError) throw existingError;

  if (
    existing?.marks_obtained !== null &&
    existing?.marks_obtained !== undefined
  ) {
    throw new Error("This assignment has already been graded.");
  }

  if (!base64 || base64.length > 7_000_000) {
    throw new Error("Invalid or oversized PDF.");
  }

  const cleanBase64 = base64.replace(/^data:application\/pdf;base64,/, "");
  const buffer = Buffer.from(cleanBase64, "base64");

  if (
    buffer.length < 5 ||
    buffer.length > 5 * 1024 * 1024 ||
    buffer.subarray(0, 5).toString() !== "%PDF-"
  ) {
    throw new Error("Please upload a valid PDF under 5 MB.");
  }

  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${accountId}/${student.id}/${examId}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from("student-submissions")
    .upload(path, buffer, {
      contentType: "application/pdf",
      upsert: true
    });

  if (uploadError) throw uploadError;

  const payload = {
    account_id: accountId,
    exam_id: examId,
    student_id: student.id,
    answer_file_url: path,
    submitted_at: new Date().toISOString(),
    marks_obtained: null,
    feedback: null
  };

  const result = existing
    ? await supabaseAdmin
      .from("assessment_submissions")
      .update(payload)
      .eq("id", existing.id)
      .eq("account_id", accountId)
      .select()
      .single()
    : await supabaseAdmin
      .from("assessment_submissions")
      .insert(payload)
      .select()
      .single();

  if (result.error) throw result.error;

  return result.data;
}

export async function getStudentQuizzes(
  userId: string,
  accountId: string
) {
  const student = await getPortalStudent(userId, accountId);
  const now = new Date().toISOString();

  const { data: quizzes, error } = await supabaseAdmin
    .from("quizzes")
    .select(
      "id, title, subject_id, class_id, instructions, total_marks, duration_minutes, start_time, end_time, subjects(name)"
    )
    .eq("account_id", accountId)
    .eq("class_id", student.class_id)
    .eq("is_published", true)
    .order("start_time");

  if (error) throw error;

  const quizIds = (quizzes || []).map((q: any) => q.id);

  const { data: questionRows, error: questionError } = quizIds.length
    ? await supabaseAdmin
      .from("quiz_questions")
      .select("quiz_id")
      .eq("account_id", accountId)
      .in("quiz_id", quizIds)
    : { data: [], error: null };

  if (questionError) throw questionError;

  const questionCounts = new Map<string, number>();

  for (const row of questionRows || []) {
    questionCounts.set(
      row.quiz_id,
      (questionCounts.get(row.quiz_id) || 0) + 1
    );
  }

  const { data: attempts, error: attemptError } = await supabaseAdmin
    .from("quiz_attempts")
    .select("id, quiz_id, marks_obtained, total_marks, submitted_at, feedback, published, status")
    .eq("account_id", accountId)
    .eq("student_id", student.id);

  if (attemptError) throw attemptError;

  return (quizzes || []).map((quiz: any) => ({
    ...quiz,
    subject_name: quiz.subjects?.name || "General",
    question_count: questionCounts.get(quiz.id) || 0,
    availability:
      now < quiz.start_time
        ? "upcoming"
        : now > quiz.end_time
          ? "closed"
          : "available",
    attempt: (attempts || []).find((a) => a.quiz_id === quiz.id) || null
  }));
}

export async function getStudentQuizQuestions(
  userId: string,
  accountId: string,
  quizId: string
) {
  const student = await getPortalStudent(userId, accountId);
  const now = Date.now();

  const { data: quiz, error } = await supabaseAdmin
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .eq("account_id", accountId)
    .eq("class_id", student.class_id)
    .eq("is_published", true)
    .single();

  if (error || !quiz) throw new Error("Quiz not found.");

  if (
    now < new Date(quiz.start_time).getTime() ||
    now > new Date(quiz.end_time).getTime()
  ) {
    throw new Error("This quiz is not currently available.");
  }

  const { data: previous } = await supabaseAdmin
    .from("quiz_attempts")
    .select("id")
    .eq("account_id", accountId)
    .eq("quiz_id", quizId)
    .eq("student_id", student.id)
    .maybeSingle();

  if (previous) throw new Error("You have already submitted this quiz.");

  const { data: existingSession, error: sessionReadError } =
    await supabaseAdmin
      .from("student_quiz_sessions")
      .select("*")
      .eq("account_id", accountId)
      .eq("quiz_id", quizId)
      .eq("student_id", student.id)
      .maybeSingle();

  if (sessionReadError) throw sessionReadError;

  let session = existingSession;

  if (!session) {
    const durationEnd = now + Number(quiz.duration_minutes) * 60_000;
    const quizEnd = new Date(quiz.end_time).getTime();

    const expiresAt = new Date(Math.min(durationEnd, quizEnd)).toISOString();

    const { data: created, error: createError } = await supabaseAdmin
      .from("student_quiz_sessions")
      .insert({
        account_id: accountId,
        quiz_id: quizId,
        student_id: student.id,
        expires_at: expiresAt
      })
      .select()
      .single();

    if (createError) throw createError;
    session = created;
  }

  if (new Date(session.expires_at).getTime() <= Date.now()) {
    throw new Error("Your quiz time has expired.");
  }

  const { data: questions, error: questionError } = await supabaseAdmin
    .from("quiz_questions")
    .select("id, question_text, options, marks, question_order")
    .eq("account_id", accountId)
    .eq("quiz_id", quizId)
    .order("question_order");

  if (questionError) throw questionError;

  return {
    quiz: {
      id: quiz.id,
      title: quiz.title,
      duration_minutes: quiz.duration_minutes,
      total_marks: quiz.total_marks,
      start_time: quiz.start_time,
      end_time: quiz.end_time,
      expires_at: session.expires_at,
      instructions: quiz.instructions
    },
    questions: (questions || []).map((q: any) => ({
      id: q.id,
      question_text: q.question_text,
      options: q.options,
      marks: q.marks
    }))
  };
}

export async function submitStudentQuiz(
  userId: string,
  accountId: string,
  quizId: string,
  answers: Record<string, number>
) {
  const student = await getPortalStudent(userId, accountId);

  const { data: quiz, error } = await supabaseAdmin
    .from("quizzes")
    .select("*")
    .eq("id", quizId)
    .eq("account_id", accountId)
    .eq("class_id", student.class_id)
    .eq("is_published", true)
    .single();

  if (error || !quiz) throw new Error("Quiz not found.");

  const { data: previous } = await supabaseAdmin
    .from("quiz_attempts")
    .select("id")
    .eq("account_id", accountId)
    .eq("quiz_id", quizId)
    .eq("student_id", student.id)
    .maybeSingle();

  if (previous) throw new Error("Quiz already submitted.");

  const { data: session, error: sessionError } = await supabaseAdmin
    .from("student_quiz_sessions")
    .select("*")
    .eq("account_id", accountId)
    .eq("quiz_id", quizId)
    .eq("student_id", student.id)
    .maybeSingle();

  if (sessionError) throw sessionError;

  if (!session) {
    throw new Error("Quiz session not found. Please start the quiz.");
  }

  if (Date.now() > new Date(session.expires_at).getTime()) {
    throw new Error("Quiz time has expired.");
  }

  const { data: questions, error: questionError } = await supabaseAdmin
    .from("quiz_questions")
    .select("id, correct_option_index, marks")
    .eq("account_id", accountId)
    .eq("quiz_id", quizId);

  if (questionError) throw questionError;

  const normalizedAnswers = answers || {};
  let score = 0;

  for (const q of questions || []) {
    const selected = normalizedAnswers[q.id];

    // Unanswered questions do not receive marks or negative marks.
    if (!Number.isInteger(selected) || selected < 0) continue;

    if (selected === q.correct_option_index) {
      score += Number(q.marks);
    } else {
      score -= Number(quiz.negative_marks || 0);
    }
  }

  const total = (questions || []).reduce(
    (sum, q) => sum + Number(q.marks),
    0
  );

  score = Math.max(0, Math.min(total, Number(score.toFixed(2))));

  const { data, error: insertError } = await supabaseAdmin
    .from("quiz_attempts")
    .insert({
      account_id: accountId,
      quiz_id: quizId,
      student_id: student.id,
      started_at: session.started_at,
      submitted_at: new Date().toISOString(),
      answers: normalizedAnswers,
      marks_obtained: score,
      total_marks: total,
      status: "submitted",
      published: false
    })
    .select(
      "id, quiz_id, marks_obtained, total_marks, submitted_at, feedback, published, status"
    )
    .single();

  if (insertError) throw insertError;

  await supabaseAdmin
    .from("student_quiz_sessions")
    .delete()
    .eq("id", session.id)
    .eq("account_id", accountId);

  return data;
}


export async function getStudentFees(
  userId: string,
  accountId: string
) {
  const student = await getPortalStudent(userId, accountId);

  const [feeResult, paymentResult, installmentResult] =
    await Promise.all([
      supabaseAdmin
        .from("fees")
        .select("*")
        .eq("account_id", accountId)
        .eq("student_id", student.id)
        .order("due_date", { ascending: true }),

      supabaseAdmin
        .from("fee_payments")
        .select("*")
        .eq("account_id", accountId)
        .eq("student_id", student.id)
        .order("date", { ascending: false }),

      supabaseAdmin
        .from("fee_installments")
        .select("*")
        .eq("account_id", accountId)
        .eq("student_id", student.id)
        .order("installment_number", { ascending: true })
    ]);

  if (feeResult.error) throw feeResult.error;
  if (paymentResult.error) throw paymentResult.error;
  if (installmentResult.error) throw installmentResult.error;

  const fees = feeResult.data || [];
  const payments = paymentResult.data || [];
  const allInstallments = installmentResult.data || [];

  const validPayments = payments.filter((payment: any) =>
    ["paid", "success"].includes(
      String(payment.status || "").toLowerCase()
    )
  );

  // -------------------------------------------------------
  // Calculate payments against each fee assignment.
  // -------------------------------------------------------

  const paidByFee = new Map<string, number>();
  const legacyPaymentByFee = new Map<string, number>();

  let unlinkedPayments = 0;

  for (const payment of validPayments) {
    const amount = Number(payment.amount || 0);

    if (payment.fee_id) {
      paidByFee.set(
        payment.fee_id,
        (paidByFee.get(payment.fee_id) || 0) + amount
      );

      if (!payment.installment_id) {
        legacyPaymentByFee.set(
          payment.fee_id,
          (legacyPaymentByFee.get(payment.fee_id) || 0) + amount
        );
      }
    } else {
      unlinkedPayments += amount;
    }
  }

  // Allocate old payments without fee_id to the oldest
  // fee assignments, preserving the existing allocation logic.
  const orderedFees = [...fees].sort((a: any, b: any) =>
    String(a.created_at || "").localeCompare(
      String(b.created_at || "")
    )
  );

  for (const fee of orderedFees) {
    if (unlinkedPayments <= 0) break;

    const alreadyPaid = paidByFee.get(fee.id) || 0;
    const remaining = Math.max(
      0,
      Number(fee.total_due || 0) - alreadyPaid
    );

    const allocated = Math.min(remaining, unlinkedPayments);

    paidByFee.set(fee.id, alreadyPaid + allocated);

    legacyPaymentByFee.set(
      fee.id,
      (legacyPaymentByFee.get(fee.id) || 0) + allocated
    );

    unlinkedPayments -= allocated;
  }

  // -------------------------------------------------------
  // Recalculate installment-level payment allocations.
  // -------------------------------------------------------

  const today = new Date().toISOString().slice(0, 10);

  const enrichedInstallments: any[] = [];

  for (const fee of fees) {
    const feeInstallments = allInstallments
      .filter((item: any) => item.fee_id === fee.id)
      .sort(
        (a: any, b: any) =>
          Number(a.installment_number) -
          Number(b.installment_number)
      );

    const feePayments = validPayments.filter(
      (payment: any) => payment.fee_id === fee.id
    );

    const directPaidByInstallment = new Map<string, number>();

    for (const payment of feePayments) {
      if (!payment.installment_id) continue;

      directPaidByInstallment.set(
        payment.installment_id,
        (directPaidByInstallment.get(payment.installment_id) || 0) +
        Number(payment.amount || 0)
      );
    }

    // General fee payments are allocated to the oldest
    // installment balances before moving to later installments.
    let legacyRemaining =
      legacyPaymentByFee.get(fee.id) || 0;

    const installmentRows = feeInstallments.map((item: any) => {
      const directPaid =
        directPaidByInstallment.get(item.id) || 0;

      const capacity = Math.max(
        0,
        Number(item.amount || 0) - directPaid
      );

      const legacyAllocated = Math.min(
        capacity,
        legacyRemaining
      );

      legacyRemaining -= legacyAllocated;

      const paidAmount = directPaid + legacyAllocated;
      const amount = Number(item.amount || 0);
      const balance = Math.max(0, amount - paidAmount);

      let calculatedStatus = "Pending";

      if (balance <= 0) {
        calculatedStatus = "Paid";
      } else if (paidAmount > 0) {
        calculatedStatus = "Partial";
      } else if (
        item.due_date &&
        String(item.due_date).slice(0, 10) < today
      ) {
        calculatedStatus = "Overdue";
      }

      return {
        ...item,
        amount,
        paid_amount: paidAmount,
        balance,
        calculated_status: calculatedStatus
      };
    });

    enrichedInstallments.push(...installmentRows);
  }

  // -------------------------------------------------------
  // Enrich fee assignments.
  // -------------------------------------------------------

  const totalDue = fees.reduce(
    (sum: number, fee: any) =>
      sum + Number(fee.total_due || 0),
    0
  );

  const paid = validPayments.reduce(
    (sum: number, payment: any) =>
      sum + Number(payment.amount || 0),
    0
  );

  const pending = Math.max(0, totalDue - paid);
  const overpayment = Math.max(0, paid - totalDue);

  const enrichedFees = fees.map((fee: any) => {
    const feePaid = paidByFee.get(fee.id) || 0;
    const balance = Math.max(
      0,
      Number(fee.total_due || 0) - feePaid
    );

    let calculatedStatus = "Pending";

    if (balance <= 0) {
      calculatedStatus = "Paid";
    } else if (feePaid > 0) {
      calculatedStatus = "Partial";
    }

    return {
      ...fee,
      paid_amount: feePaid,
      balance,
      calculated_status: calculatedStatus
    };
  });

  return {
    student: {
      id: student.id,
      name: student.name,
      class_id: student.class_id
    },
    fees: enrichedFees,
    installments: enrichedInstallments,
    payments,
    summary: {
      totalDue,
      paid,
      pending,
      overpayment,
      collectionPercentage: totalDue
        ? Math.min(100, Math.round((paid / totalDue) * 100))
        : 0
    }
  };
}
