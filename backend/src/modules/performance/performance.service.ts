import { randomUUID } from "crypto";
import { supabaseAdmin } from "../../config/supabase";

const BUCKET = "student-submissions";

type AuthActor = {
  userId: string;
  accountId: string;
  role: string;
  name: string;
};

export type UploadFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

function fail(message: string): never {
  throw new Error(message);
}

function assertStaff(actor: AuthActor) {
  if (!["admin", "superadmin", "principal", "teacher"].includes(actor.role.toLowerCase())) {
    fail("Staff access only.");
  }
}


async function studentForAuth(authUserId: string, accountId: string) {
  // Step 1: Resolve the authenticated user through the explicit mapping.
  const { data: link, error: linkError } = await supabaseAdmin
    .from("student_auth_links")
    .select("student_id")
    .eq("auth_user_id", authUserId)
    .eq("account_id", accountId)
    .maybeSingle();

  if (linkError) throw linkError;

  if (!link?.student_id) {
    fail("Student profile is not linked to this account.");
  }

  // Step 2: Resolve the actual student record.
  // Avoid ambiguous PostgREST relationship joins.
  const { data: student, error: studentError } = await supabaseAdmin
    .from("students")
    .select("id, account_id, name, class_id, status")
    .eq("id", link.student_id)
    .eq("account_id", accountId)
    .maybeSingle();

  if (studentError) throw studentError;

  if (!student) {
    fail("The linked student record could not be found.");
  }

  // Step 3: Verify the authenticated profile.
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("id, account_id, role, is_active")
    .eq("id", authUserId)
    .eq("account_id", accountId)
    .maybeSingle();

  if (profileError) throw profileError;

  if (
    !profile ||
    profile.role !== "student" ||
    !profile.is_active
  ) {
    fail("Student account is inactive or unauthorized.");
  }

  if (String(student.status).toLowerCase() !== "active") {
    fail("Student account is inactive.");
  }

  return student;
}

async function classDetails(accountId: string, classId: string) {
  const { data, error } = await supabaseAdmin
    .from("classes")
    .select("id, name")
    .eq("account_id", accountId)
    .eq("id", classId)
    .single();

  if (error) throw error;
  return data;
}

async function studentCanAccessAssignment(
  accountId: string,
  assignment: any,
  student: any
) {
  if (assignment.audience === "students") {
    return (assignment.target_student_ids || []).includes(student.id);
  }

  if (!assignment.class_id || assignment.class_id !== student.class_id) return false;

  if (!assignment.section || assignment.section === "All") return true;

  const { data, error } = await supabaseAdmin
    .from("students")
    .select("section")
    .eq("account_id", accountId)
    .eq("id", student.id)
    .single();

  if (error) throw error;
  return data?.section === assignment.section;
}

async function signedFileUrl(path: string | null) {
  if (!path) return null;

  // Old rows may contain a URL. Do not try to sign those as object paths.
  if (/^https?:\/\//i.test(path)) return path;

  const { data, error } = await supabaseAdmin.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 30);

  if (error) throw error;
  return data.signedUrl;
}

export async function listStaffPerformance(actor: AuthActor) {
  assertStaff(actor);

  const [assignments, submissions, quizzes, attempts] = await Promise.all([
    supabaseAdmin.from("student_assignments").select("*")
      .eq("account_id", actor.accountId).order("created_at", { ascending: false }),
    supabaseAdmin.from("student_assignment_submissions").select("*")
      .eq("account_id", actor.accountId).order("submitted_at", { ascending: false }),
    supabaseAdmin.from("quizzes").select("*")
      .eq("account_id", actor.accountId).order("created_at", { ascending: false }),
    supabaseAdmin.from("quiz_attempts").select("*")
      .eq("account_id", actor.accountId).order("submitted_at", { ascending: false }),
  ]);

  for (const result of [assignments, submissions, quizzes, attempts]) {
    if (result.error) throw result.error;
  }

  const assignmentRows = assignments.data || [];
  const submissionRows = submissions.data || [];
  const quizRows = quizzes.data || [];
  const attemptRows = attempts.data || [];

  const quizIds = quizRows.map((row) => row.id);

  const [studentsResult, questionsResult, subjectsResult, classesResult] = await Promise.all([
    supabaseAdmin.from("students").select("id, name, class_id, section, roll_no")
      .eq("account_id", actor.accountId),
    quizIds.length
      ? supabaseAdmin.from("quiz_questions")
          .select("id, quiz_id, question_text, options, marks, question_order")
          .eq("account_id", actor.accountId).in("quiz_id", quizIds)
          .order("question_order", { ascending: true })
      : Promise.resolve({ data: [], error: null } as any),
    supabaseAdmin.from("subjects").select("id, name")
      .eq("account_id", actor.accountId),
    supabaseAdmin.from("classes").select("id, name")
      .eq("account_id", actor.accountId),
  ]);

  for (const result of [studentsResult, questionsResult, subjectsResult, classesResult]) {
    if (result.error) throw result.error;
  }

  const studentMap = new Map((studentsResult.data || []).map((row: any) => [row.id, row]));
  const subjectMap = new Map((subjectsResult.data || []).map((row: any) => [row.id, row.name]));
  const classMap = new Map((classesResult.data || []).map((row: any) => [row.id, row.name]));
  const questionRows = questionsResult.data || [];

  const enrichedAssignments = await Promise.all(
    assignmentRows.map(async (row: any) => ({
      ...row,
      class_name: classMap.get(row.class_id) || "",
      subject_name: subjectMap.get(row.subject_id) || "—",
      assignment_pdf_signed_url: await signedFileUrl(row.assignment_pdf_url),
      submissions: await Promise.all(
        submissionRows
          .filter((sub: any) => sub.assignment_id === row.id)
          .map(async (sub: any) => ({
            ...sub,
            student_name: (studentMap.get(sub.student_id) as any)?.name || "Student",
            answer_pdf_signed_url: await signedFileUrl(sub.answer_pdf_url),
          }))
      ),
    }))
  );

  const enrichedQuizzes = quizRows.map((row: any) => ({
    ...row,
    class_name: classMap.get(row.class_id) || "",
    subject_name: subjectMap.get(row.subject_id) || "",
    questions: questionRows
      .filter((question: any) => question.quiz_id === row.id)
      .map((question: any) => ({
        ...question,
        // Staff may see the correct answer; student endpoints never return it.
        correct_option_index: question.correct_option_index,
      })),
    attempts: attemptRows
      .filter((attempt: any) => attempt.quiz_id === row.id)
      .map((attempt: any) => ({
        ...attempt,
        student_name: (studentMap.get(attempt.student_id) as any)?.name || "Student",
      })),
  }));

  return {
    assignments: enrichedAssignments,
    quizzes: enrichedQuizzes,
    students: studentsResult.data || [],
  };
}

export async function createAssignment(actor: AuthActor, input: any, file?: UploadFile) {
  assertStaff(actor);

  if (!input.title?.trim()) fail("Assignment title is required.");
  if (!input.class_id && input.audience !== "students") fail("Choose a class.");
  if (!Number.isFinite(Number(input.total_marks)) || Number(input.total_marks) <= 0) {
    fail("Enter valid maximum marks.");
  }

  const audience = input.audience === "students" ? "students" : "class";
  const targetIds: string[] = Array.isArray(input.target_student_ids)
    ? input.target_student_ids
    : [];

  if (audience === "students" && targetIds.length === 0) {
    fail("Choose at least one student.");
  }

  if (input.class_id) await classDetails(actor.accountId, input.class_id);

  let filePath: string | null = null;
  if (file) {
    if (file.mimetype !== "application/pdf") fail("Assignment attachment must be a PDF.");
    const path = `${actor.accountId}/assignments/${randomUUID()}.pdf`;
    const { error } = await supabaseAdmin.storage.from(BUCKET)
      .upload(path, file.buffer, { contentType: "application/pdf", upsert: false });
    if (error) throw error;
    filePath = path;
  }

  const { data, error } = await supabaseAdmin
    .from("student_assignments")
    .insert({
      account_id: actor.accountId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      subject_id: input.subject_id || null,
      class_id: input.class_id || null,
      section: input.section || "All",
      audience,
      target_student_ids: audience === "students" ? targetIds : [],
      due_date: input.due_date || null,
      total_marks: Number(input.total_marks),
      assignment_pdf_url: filePath,
      is_active: input.is_active !== false,
      created_by: actor.userId,
    })
    .select("*")
    .single();

  if (error) {
    if (filePath) await supabaseAdmin.storage.from(BUCKET).remove([filePath]);
    throw error;
  }

  return { ...data, assignment_pdf_signed_url: await signedFileUrl(data.assignment_pdf_url) };
}

export async function deleteAssignment(actor: AuthActor, assignmentId: string) {
  assertStaff(actor);

  const { data: assignment, error: readError } = await supabaseAdmin
    .from("student_assignments").select("id, assignment_pdf_url")
    .eq("account_id", actor.accountId).eq("id", assignmentId).single();

  if (readError) throw readError;

  const { error } = await supabaseAdmin.from("student_assignments")
    .delete().eq("account_id", actor.accountId).eq("id", assignmentId);

  if (error) throw error;

  if (assignment.assignment_pdf_url && !/^https?:\/\//i.test(assignment.assignment_pdf_url)) {
    await supabaseAdmin.storage.from(BUCKET).remove([assignment.assignment_pdf_url]);
  }
}

export async function submitAssignment(
  authUserId: string,
  accountId: string,
  assignmentId: string,
  file: UploadFile
) {
  if (!file || file.mimetype !== "application/pdf") fail("Upload a PDF file.");
  if (file.size > 10 * 1024 * 1024) fail("PDF must be 10 MB or smaller.");

  const student = await studentForAuth(authUserId, accountId);
  const { data: assignment, error: assignmentError } = await supabaseAdmin
    .from("student_assignments").select("*")
    .eq("account_id", accountId).eq("id", assignmentId)
    .eq("is_active", true).single();

  if (assignmentError) throw assignmentError;
  if (!(await studentCanAccessAssignment(accountId, assignment, student))) {
    fail("This assignment is not assigned to your account.");
  }

  if (assignment.due_date && new Date(`${assignment.due_date}T23:59:59`) < new Date()) {
    fail("The submission deadline has passed.");
  }

  const { data: existing, error: existingError } = await supabaseAdmin
    .from("student_assignment_submissions").select("*")
    .eq("account_id", accountId).eq("assignment_id", assignmentId)
    .eq("student_id", student.id).maybeSingle();

  if (existingError) throw existingError;
  if (existing?.marks_obtained !== null && existing?.marks_obtained !== undefined) {
    fail("This submission has already been graded.");
  }

  const path = `${accountId}/submissions/${assignmentId}/${student.id}/${randomUUID()}.pdf`;
  const { error: uploadError } = await supabaseAdmin.storage.from(BUCKET)
    .upload(path, file.buffer, { contentType: "application/pdf", upsert: false });

  if (uploadError) throw uploadError;

  const payload = {
    account_id: accountId,
    assignment_id: assignmentId,
    student_id: student.id,
    answer_pdf_url: path,
    file_name: file.originalname,
    submitted_at: new Date().toISOString(),
    marks_obtained: null,
    feedback: null,
  };

  const result = existing
    ? await supabaseAdmin.from("student_assignment_submissions")
        .update(payload).eq("id", existing.id).select("*").single()
    : await supabaseAdmin.from("student_assignment_submissions")
        .insert(payload).select("*").single();

  if (result.error) {
    await supabaseAdmin.storage.from(BUCKET).remove([path]);
    throw result.error;
  }

  return {
    ...result.data,
    answer_pdf_signed_url: await signedFileUrl(path),
  };
}

export async function gradeAssignmentSubmission(
  actor: AuthActor,
  submissionId: string,
  marks: number,
  feedback: string
) {
  assertStaff(actor);

  if (!Number.isFinite(marks) || marks < 0) fail("Enter valid marks.");

  const { data: submission, error: readError } = await supabaseAdmin
    .from("student_assignment_submissions")
    .select("id, assignment_id")
    .eq("account_id", actor.accountId).eq("id", submissionId).single();

  if (readError) throw readError;

  const { data: assignment, error: assignmentError } = await supabaseAdmin
    .from("student_assignments").select("total_marks")
    .eq("account_id", actor.accountId).eq("id", submission.assignment_id).single();

  if (assignmentError) throw assignmentError;
  if (marks > Number(assignment.total_marks)) fail("Marks cannot exceed maximum marks.");

  const { data, error } = await supabaseAdmin.from("student_assignment_submissions")
    .update({
      marks_obtained: marks,
      feedback: feedback?.trim() || null,
      graded_by: actor.userId,
      graded_at: new Date().toISOString(),
    })
    .eq("account_id", actor.accountId).eq("id", submissionId)
    .select("*").single();

  if (error) throw error;
  return data;
}

export async function createQuiz(actor: AuthActor, input: any) {
  assertStaff(actor);

  const questions = Array.isArray(input.questions) ? input.questions : [];
  if (!input.title?.trim()) fail("Quiz title is required.");
  if (!input.subject_id) {
    fail("Choose a subject for this quiz.");
  }

  const { data: subject, error: subjectError } = await supabaseAdmin
    .from("subjects")
    .select("id")
    .eq("id", input.subject_id)
    .eq("account_id", actor.accountId)
    .maybeSingle();

  if (subjectError) throw subjectError;

  if (!subject) {
    fail("Selected subject does not belong to this institution.");
  }

  if (!input.class_id) fail("Choose a class.");
  if (!questions.length) fail("Add at least one question.");
  if (!Number.isFinite(Number(input.duration_minutes)) || Number(input.duration_minutes) < 1) {
    fail("Quiz duration must be at least one minute.");
  }

  await classDetails(actor.accountId, input.class_id);

  const startTime = new Date(input.start_time);
  const endTime = new Date(input.end_time);
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime()) || endTime <= startTime) {
    fail("Choose a valid quiz start and end time.");
  }

  const cleanQuestions = questions.map((q: any, index: number) => {
    if (!q.question_text?.trim()) fail(`Question ${index + 1} is empty.`);
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.some((o: any) => !String(o).trim())) {
      fail(`Question ${index + 1} must have at least two non-empty options.`);
    }
    const correct = Number(q.correct_option_index);
    if (!Number.isInteger(correct) || correct < 0 || correct >= q.options.length) {
      fail(`Question ${index + 1} has an invalid correct answer.`);
    }
    const marks = Number(q.marks ?? input.positive_marks ?? 1);
    if (!Number.isFinite(marks) || marks <= 0) fail(`Question ${index + 1} has invalid marks.`);
    return {
      question_text: q.question_text.trim(),
      options: q.options.map((o: string) => String(o).trim()),
      correct_option_index: correct,
      marks,
      question_order: index + 1,
    };
  });

  const totalMarks = cleanQuestions.reduce((sum: number, q: any) => sum + q.marks, 0);

  const { data: quiz, error: quizError } = await supabaseAdmin.from("quizzes")
    .insert({
      account_id: actor.accountId,
      title: input.title.trim(),
      subject_id: subject.id,
      class_id: input.class_id,
      instructions: input.instructions?.trim() || null,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
      duration_minutes: Number(input.duration_minutes),
      total_marks: totalMarks,
      positive_marks: Number(input.positive_marks ?? 1),
      negative_marks: Number(input.negative_marks ?? 0),
      is_published: input.is_published !== false,
      created_by: actor.userId,
    })
    .select("*").single();

  if (quizError) throw quizError;

  const questionInsert = await supabaseAdmin.from("quiz_questions").insert(
    cleanQuestions.map((q: any) => ({ ...q, account_id: actor.accountId, quiz_id: quiz.id }))
  );

  if (questionInsert.error) {
    await supabaseAdmin.from("quizzes").delete()
      .eq("account_id", actor.accountId).eq("id", quiz.id);
    throw questionInsert.error;
  }

  return { ...quiz, question_count: cleanQuestions.length };
}

export async function deleteQuiz(actor: AuthActor, quizId: string) {
  assertStaff(actor);
  const { error } = await supabaseAdmin.from("quizzes")
    .delete().eq("account_id", actor.accountId).eq("id", quizId);
  if (error) throw error;
}

export async function listStudentPerformance(
  authUserId: string,
  accountId: string
) {
  const student = await studentForAuth(authUserId, accountId);

  const [
    assignmentsResult,
    submissionsResult,
    quizzesResult,
    attemptsResult,
    subjectsResult,
    classesResult,
  ] = await Promise.all([
    supabaseAdmin
      .from("student_assignments")
      .select("*")
      .eq("account_id", accountId)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),

    supabaseAdmin
      .from("student_assignment_submissions")
      .select("*")
      .eq("account_id", accountId)
      .eq("student_id", student.id),

    supabaseAdmin
      .from("quizzes")
      .select("*")
      .eq("account_id", accountId)
      .eq("class_id", student.class_id)
      .eq("is_published", true)
      .order("start_time", { ascending: true }),

    supabaseAdmin
      .from("quiz_attempts")
      .select("*")
      .eq("account_id", accountId)
      .eq("student_id", student.id),

    supabaseAdmin
      .from("subjects")
      .select("id, name")
      .eq("account_id", accountId),

    supabaseAdmin
      .from("classes")
      .select("id, name")
      .eq("account_id", accountId),
  ]);

  for (const result of [
    assignmentsResult,
    submissionsResult,
    quizzesResult,
    attemptsResult,
    subjectsResult,
    classesResult,
  ]) {
    if (result.error) throw result.error;
  }

  const subjectMap = new Map(
    (subjectsResult.data || []).map((row: any) => [row.id, row.name])
  );

  const classMap = new Map(
    (classesResult.data || []).map((row: any) => [row.id, row.name])
  );

  const assignments = [];

  for (const assignment of assignmentsResult.data || []) {
    if (!(await studentCanAccessAssignment(accountId, assignment, student))) {
      continue;
    }

    const classRow = assignment.class_id
      ? await classDetails(accountId, assignment.class_id)
      : null;

    assignments.push({
      ...assignment,
      class_name:
        classRow?.name || classMap.get(assignment.class_id) || "",
      subject_name: subjectMap.get(assignment.subject_id) || "—",
      assignment_pdf_signed_url: await signedFileUrl(
        assignment.assignment_pdf_url
      ),
    });
  }

  const quizzes = quizzesResult.data || [];
  const attempts = attemptsResult.data || [];

  const enrichedQuizzes = await Promise.all(
    quizzes.map(async (quiz: any) => {
      const { data: questions, error: questionError } = await supabaseAdmin
        .from("quiz_questions")
        .select(
          "id, question_text, options, marks, question_order"
        )
        .eq("account_id", accountId)
        .eq("quiz_id", quiz.id)
        .order("question_order", { ascending: true });

      if (questionError) throw questionError;

      return {
        ...quiz,
        subject_name: subjectMap.get(quiz.subject_id) || "—",
        class_name: classMap.get(quiz.class_id) || "",
        questions: (questions || []).map((q: any) => ({
          id: q.id,
          question_text: q.question_text,
          options: q.options,
          marks: q.marks,
          question_order: q.question_order,
        })),
        attempts: attempts
          .filter((attempt: any) => attempt.quiz_id === quiz.id)
          .map((attempt: any) => ({
            id: attempt.id,
            quiz_id: attempt.quiz_id,
            student_id: attempt.student_id,
            submitted_at: attempt.submitted_at,
            status: attempt.status,
            published: Boolean(attempt.published),

            // Do not reveal unpublished marks or feedback to students.
            marks_obtained: attempt.published
              ? attempt.marks_obtained
              : null,
            total_marks: attempt.published
              ? attempt.total_marks
              : null,
            feedback: attempt.published
              ? attempt.feedback
              : null,
          })),
      };
    })
  );

  const submissions = await Promise.all(
    (submissionsResult.data || []).map(async (row: any) => ({
      ...row,
      answer_pdf_signed_url: await signedFileUrl(row.answer_pdf_url),
    }))
  );

  return {
    student,
    assignments,
    quizzes: enrichedQuizzes,
    submissions,
  };
}

export async function startQuiz(authUserId: string, accountId: string, quizId: string) {
  const student = await studentForAuth(authUserId, accountId);
  const { data: quiz, error } = await supabaseAdmin.from("quizzes").select("*")
    .eq("account_id", accountId).eq("id", quizId).eq("is_published", true).single();

  if (error) throw error;
  if (quiz.class_id !== student.class_id) fail("This quiz is not assigned to your class.");

  const now = new Date();
  const starts = new Date(quiz.start_time);
  const ends = new Date(quiz.end_time);
  if (now < starts || now > ends) fail("This quiz is not currently available.");

  const { data: existing, error: existingError } = await supabaseAdmin.from("quiz_attempts")
    .select("id").eq("account_id", accountId).eq("quiz_id", quizId)
    .eq("student_id", student.id).maybeSingle();

  if (existingError) throw existingError;
  if (existing) fail("You have already submitted this quiz.");

  const expiresAt = new Date(Math.min(
    now.getTime() + Number(quiz.duration_minutes) * 60_000,
    ends.getTime()
  ));

  const { error: sessionError } = await supabaseAdmin
    .from("student_quiz_sessions")
    .upsert({
      account_id: accountId,
      quiz_id: quizId,
      student_id: student.id,
      started_at: now.toISOString(),
      expires_at: expiresAt.toISOString(),
    }, { onConflict: "account_id,quiz_id,student_id", ignoreDuplicates: true });

  if (sessionError) throw sessionError;

  const { data: actualSession, error: actualError } = await supabaseAdmin
    .from("student_quiz_sessions").select("*")
    .eq("account_id", accountId).eq("quiz_id", quizId)
    .eq("student_id", student.id).single();

  if (actualError) throw actualError;

  const { data: questions, error: questionsError } = await supabaseAdmin
    .from("quiz_questions")
    .select("id, question_text, options, marks, question_order")
    .eq("account_id", accountId).eq("quiz_id", quizId)
    .order("question_order", { ascending: true });

  if (questionsError) throw questionsError;

  return {
    quiz: {
      id: quiz.id,
      title: quiz.title,
      instructions: quiz.instructions,
      duration_minutes: quiz.duration_minutes,
      total_marks: quiz.total_marks,
      positive_marks: quiz.positive_marks,
      negative_marks: quiz.negative_marks,
    },
    session: actualSession,
    questions: questions || [],
  };
}

export async function submitQuiz(
  authUserId: string,
  accountId: string,
  quizId: string,
  answers: Record<string, number>
) {
  const student = await studentForAuth(authUserId, accountId);

  const { data: session, error: sessionError } = await supabaseAdmin
    .from("student_quiz_sessions").select("*")
    .eq("account_id", accountId).eq("quiz_id", quizId)
    .eq("student_id", student.id).single();

  if (sessionError) throw sessionError;
  if (new Date() > new Date(session.expires_at)) fail("Quiz time has expired.");

  const { data: existing, error: existingError } = await supabaseAdmin
    .from("quiz_attempts").select("id")
    .eq("account_id", accountId).eq("quiz_id", quizId)
    .eq("student_id", student.id).maybeSingle();

  if (existingError) throw existingError;
  if (existing) fail("This quiz has already been submitted.");

  const { data: quiz, error: quizError } = await supabaseAdmin.from("quizzes")
    .select("total_marks, positive_marks, negative_marks")
    .eq("account_id", accountId).eq("id", quizId).single();

  if (quizError) throw quizError;

  const { data: questions, error: questionsError } = await supabaseAdmin
    .from("quiz_questions").select("id, correct_option_index, options, marks")
    .eq("account_id", accountId).eq("quiz_id", quizId);

  if (questionsError) throw questionsError;

  let score = 0;
  const safeAnswers: Record<string, number> = {};

  for (const question of questions || []) {
    const selected = Number(answers?.[question.id]);
    if (Number.isInteger(selected) && selected >= 0 && selected < question.options.length) {
      safeAnswers[question.id] = selected;
      if (selected === question.correct_option_index) {
        score += Number(question.marks ?? quiz.positive_marks ?? 1);
      } else {
        score -= Number(quiz.negative_marks ?? 0);
      }
    }
  }

  score = Math.max(0, Math.min(Number(quiz.total_marks), Number(score.toFixed(2))));

  const { data, error } = await supabaseAdmin.from("quiz_attempts")
    .insert({
      account_id: accountId,
      quiz_id: quizId,
      student_id: student.id,
      started_at: session.started_at,
      submitted_at: new Date().toISOString(),
      answers: safeAnswers,
      marks_obtained: score,
      total_marks: Number(quiz.total_marks),
      status: "submitted",
      published: false,
    })
    .select("id, quiz_id, submitted_at, status")
    .single();

  if (error) throw error;

  return { ...data, message: "Quiz submitted. Results will appear after the teacher publishes them." };
}

export async function publishQuizAttempt(
  actor: AuthActor,
  attemptId: string,
  feedback: string
) {
  assertStaff(actor);

  const { data, error } = await supabaseAdmin
    .from("quiz_attempts")
    .update({
      published: true,
      feedback: feedback?.trim() || null,
      graded_by: actor.userId,
      graded_at: new Date().toISOString(),
    })
    .eq("account_id", actor.accountId)
    .eq("id", attemptId)
    .select(`
      id,
      account_id,
      quiz_id,
      student_id,
      published,
      feedback,
      graded_by,
      graded_at,
      marks_obtained,
      total_marks,
      submitted_at,
      status
    `)
    .single();

  if (error) {
    console.error("Quiz publication failed:", error);
    throw new Error(error.message);
  }

  if (!data || data.published !== true) {
    throw new Error("Quiz result publication could not be verified.");
  }

  return data;
}