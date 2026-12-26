import crypto from "crypto";
import { Router } from "express";
import { z } from "zod";
import { supabaseAdmin } from "../../config/supabase";
import { requireAuth } from "../../middleware/requireAuth";
import { randomUUID } from "crypto";

const router = Router();
router.use(requireAuth);

const schema = z.object({
  admissionNo: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(160),
  loginEmail: z.string().trim().email().optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  dob: z.string().optional(),
  className: z.string().trim().optional(),
  section: z.string().trim().optional(),
  batchId: z.string().uuid().optional().or(z.literal("")),
  rollNo: z.string().trim().optional(),
  parentName: z.string().trim().optional(),
  parentPhone: z.string().trim().optional(),
  parentEmail: z.string().trim().email().optional().or(z.literal("")),
  parentOccupation: z.string().trim().max(120).optional(),
  address: z.string().trim().optional(),
  avatar: z.string().trim().optional(),
  status: z.enum(["Active", "Inactive", "Suspended"]).optional(),
  admissionDate: z.string().optional(),
  bloodGroup: z.string().trim().optional(),
  emergencyContact: z.string().trim().optional(),
  totalFee: z.coerce.number().min(0).optional(),
  paidFee: z.coerce.number().min(0).optional(),
  feeStatus: z.enum(["Paid", "Partial", "Pending"]).optional(),
  attendanceRate: z.coerce.number().min(0).max(100).optional(),
  referralSource: z.string().trim().max(120).optional(),
  referenceName: z.string().trim().optional(),
  referencePhone: z.string().trim().optional(),
  referenceRelation: z.string().trim().optional(),
  hasSiblingEnrolled: z.boolean().optional(),
  siblingStudentId: z.string().uuid().optional().or(z.literal("")),
  schoolName: z.string().trim().optional(),
  schoolStandard: z.string().trim().optional(),
  schoolDivision: z.string().trim().optional(),
  weekdaySchoolTiming: z.string().trim().optional(),
  saturdaySchoolTiming: z.string().trim().optional(),
  academicLevel: z.enum(["Low", "Medium", "High"]).optional().or(z.literal("")),
  schoolMarks: z.coerce.number().optional(),
  schoolMarksMax: z.coerce.number().optional(),
  admissionCategory: z.string().trim().optional(),
  subjectNames: z.array(z.string()).optional(),
  subjectIds: z.array(z.string().uuid()).optional()
}).passthrough();

function normalize(body: any) {
  return {
    admissionNo: body.admissionNo ?? body.student_id,
    name: body.name,
    loginEmail: body.loginEmail ?? body.login_email ?? body.email ?? "",
    gender: body.gender,
    dob: body.dob ?? body.date_of_birth,
    className: body.className ?? body.class_name,
    section: body.section,
    batchId: body.batchId ?? body.batch_id,
    rollNo: body.rollNo ?? body.roll_no,
    parentName: body.parentName ?? body.parent_name,
    parentPhone: body.parentPhone ?? body.parent_phone,
    parentEmail: body.parentEmail ?? body.parent_email,
    parentOccupation:
      body.parentOccupation ?? body.parent_occupation ?? "",
    address: body.address,
    avatar: body.avatar ?? body.profile_photo_url,
    status: body.status
      ? String(body.status).toLowerCase() === "inactive" ? "Inactive"
        : String(body.status).toLowerCase() === "suspended" ? "Suspended" : "Active"
      : undefined,
    admissionDate: body.admissionDate ?? body.admission_date,
    bloodGroup: body.bloodGroup ?? body.blood_group,
    emergencyContact: body.emergencyContact ?? body.emergency_contact,
    totalFee: body.totalFee ?? body.total_fee,
    paidFee: body.paidFee ?? body.paid_fee,
    feeStatus: body.feeStatus ?? body.fee_status
      ? String(body.feeStatus ?? body.fee_status).toLowerCase() === "paid" ? "Paid"
        : String(body.feeStatus ?? body.fee_status).toLowerCase() === "partial" ? "Partial" : "Pending"
      : undefined,
    attendanceRate: body.attendanceRate ?? body.attendance_rate,
    referralSource: body.referralSource ?? body.referral_source,
    referenceName: body.referenceName ?? body.reference_name,
    referencePhone: body.referencePhone ?? body.reference_phone,
    referenceRelation: body.referenceRelation ?? body.reference_relation,
    hasSiblingEnrolled: body.hasSiblingEnrolled ?? body.has_sibling_enrolled,
    siblingStudentId: body.siblingStudentId ?? body.sibling_student_id,
    schoolName: body.schoolName ?? body.school_name,
    schoolStandard: body.schoolStandard ?? body.school_standard,
    schoolDivision: body.schoolDivision ?? body.school_division,
    weekdaySchoolTiming:
      body.weekdaySchoolTiming ?? body.weekday_school_timing,
    saturdaySchoolTiming:
      body.saturdaySchoolTiming ?? body.saturday_school_timing,
    academicLevel: body.academicLevel ?? body.academic_level,
    schoolMarks: body.schoolMarks ?? body.school_marks,
    schoolMarksMax: body.schoolMarksMax ?? body.school_marks_max,
    admissionCategory: body.admissionCategory ?? body.admission_category,
    subjectNames: body.subjectNames ?? body.subject_names,
    subjectIds: body.subjectIds ?? body.subject_ids
  };
}

function toApiStudent(row: any, parent?: any, classRow?: any, batch?: any) {
  return {
    id: row.id,
    student_id: row.student_id,
    name: row.name,
    email: row.email || "",
    login_email: row.email || "",
    batch_id: row.batch_id || "",
    batch_name: batch?.name || "",
    gender: row.gender || "Male",
    dob: row.date_of_birth || "",
    class_name: classRow?.name || "",
    section: row.section || "",
    roll_no: row.roll_no || "",
    parent_name: parent?.name || "",
    parent_phone: parent?.phone || "",
    parent_email: parent?.email || "",
    parent_occupation: parent?.occupation || "",
    address: row.address || parent?.address || "",
    profile_photo_url: row.profile_photo_url || "",
    status: row.status || "active",
    admission_date: row.admission_date || "",
    blood_group: row.blood_group || "",
    emergency_contact: row.emergency_contact || "",
    fee_status: row.fee_status || "pending",
    total_fee: Number(row.total_fee || 0),
    paid_fee: Number(row.paid_fee || 0),
    attendance_rate: Number(row.attendance_rate || 0),
    referral_source: row.referral_source || "",
    reference_name: row.reference_name || "",
    reference_phone: row.reference_phone || "",
    reference_relation: row.reference_relation || "",
    has_sibling_enrolled: Boolean(row.has_sibling_enrolled),
    sibling_student_id: row.sibling_student_id || "",
    school_name: row.school_name || "",
    school_standard: row.school_standard || "",
    school_division: row.school_division || "",
    weekday_school_timing: row.weekday_school_timing || "",
    saturday_school_timing: row.saturday_school_timing || "",
    academic_level: row.academic_level || "",
    school_marks: row.school_marks,
    school_marks_max: row.school_marks_max,
    admission_category: row.admission_category || "regular",
    subject_names: row.subject_names || []
  };
}

async function getStudentPhotoUrl(value: string | null | undefined) {
  if (!value) return "";

  // Support previously saved external URLs.
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const { data, error } = await supabaseAdmin.storage
    .from("student-photos")
    .createSignedUrl(value, 60 * 60);

  if (error) {
    console.error("Student photo URL error:", error.message);
    return "";
  }

  return data.signedUrl;
}

async function resolveStudentSubjectIds(
  accountId: string,
  subjectNames?: string[],
  suppliedSubjectIds?: string[]
): Promise<string[] | undefined> {
  // If the request did not change subject names, retain ID-based behaviour.
  if (subjectNames === undefined) {
    if (suppliedSubjectIds === undefined) return undefined;

    const ids = [...new Set(suppliedSubjectIds)];

    if (!ids.length) return [];

    const { data, error } = await supabaseAdmin
      .from("subjects")
      .select("id")
      .eq("account_id", accountId)
      .eq("status", "active")
      .in("id", ids);

    if (error) throw error;

    if ((data || []).length !== ids.length) {
      throw new Error("One or more selected subjects are invalid.");
    }

    return ids;
  }

  // When names are explicitly edited, they become the source of truth.
  const names = [
    ...new Set(
      subjectNames
        .map((name) => String(name).trim())
        .filter(Boolean)
    )
  ];

  if (!names.length) return [];

  const { data, error } = await supabaseAdmin
    .from("subjects")
    .select("id, name")
    .eq("account_id", accountId)
    .eq("status", "active");

  if (error) throw error;

  const wantedNames = new Set(
    names.map((name) => name.toLowerCase())
  );

  return (data || [])
    .filter((subject: any) =>
      wantedNames.has(String(subject.name).trim().toLowerCase())
    )
    .map((subject: any) => subject.id);
}

async function enrich(rows: any[], accountId: string) {
  const parentIds = [...new Set(rows.map(r => r.parent_id).filter(Boolean))];
  const classIds = [...new Set(rows.map(r => r.class_id).filter(Boolean))];
  const batchIds = [...new Set(rows.map(r => r.batch_id).filter(Boolean))];
  const studentIds = rows.map(row => row.id);

  const [p, c, b, linksResult] = await Promise.all([
    parentIds.length
      ? supabaseAdmin.from("parents").select("*").eq("account_id", accountId).in("id", parentIds)
      : Promise.resolve({ data: [], error: null }),
    classIds.length
      ? supabaseAdmin.from("classes").select("*").eq("account_id", accountId).in("id", classIds)
      : Promise.resolve({ data: [], error: null }),
    batchIds.length
      ? supabaseAdmin.from("batches").select("*").eq("account_id", accountId).in("id", batchIds)
      : Promise.resolve({ data: [], error: null }),
    studentIds.length
      ? supabaseAdmin
        .from("student_subjects")
        .select("student_id, subject_id")
        .eq("account_id", accountId)
        .in("student_id", studentIds)
      : Promise.resolve({ data: [], error: null })
  ]);

  if (p.error || c.error || b.error) throw p.error || c.error || b.error;
  if (linksResult.error) throw linksResult.error;

  const linkedSubjectIds = [
    ...new Set(
      (linksResult.data || []).map((link: any) => link.subject_id)
    ),
  ];

  const { data: linkedSubjects, error: linkedSubjectsError } =
    linkedSubjectIds.length
      ? await supabaseAdmin
          .from("subjects")
          .select("id, name")
          .eq("account_id", accountId)
          .in("id", linkedSubjectIds)
      : { data: [], error: null };

  if (linkedSubjectsError) throw linkedSubjectsError;

  const subjectNameById = new Map(
    (linkedSubjects || []).map((subject: any) => [
      subject.id,
      subject.name,
    ])
  );

  const parents = new Map((p.data || []).map((x: any) => [x.id, x]));
  const classes = new Map((c.data || []).map((x: any) => [x.id, x]));
  const batches = new Map((b.data || []).map((x: any) => [x.id, x]));

  const subjectIdsByStudent = new Map<string, string[]>();
  for (const link of linksResult.data || []) {
    const current = subjectIdsByStudent.get(link.student_id) || [];
    current.push(link.subject_id);
    subjectIdsByStudent.set(link.student_id, current);
  }

  return Promise.all(
    rows.map(async (row) => {
      const student = toApiStudent(
        row,
        parents.get(row.parent_id),
        classes.get(row.class_id),
        batches.get(row.batch_id)
      );

      const photoUrl = await getStudentPhotoUrl(
        row.profile_photo_url
      );

      return {
        ...student,
        profile_photo_url: photoUrl,
        avatar: photoUrl,
        subject_ids: subjectIdsByStudent.get(row.id) || [],
        subject_names: [
          ...new Set([
            ...(Array.isArray(row.subject_names)
              ? row.subject_names
              : []),
            ...(subjectIdsByStudent.get(row.id) || [])
              .map((id) => subjectNameById.get(id))
              .filter(Boolean),
          ]),
        ]
      };
    })
  );
}

async function resolveClass(accountId: string, className?: string) {
  if (!className) return null;
  const { data, error } = await supabaseAdmin.from("classes")
    .select("id,name")
    .eq("account_id", accountId)
    .eq("name", className)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error(`Class "${className}" does not exist or is inactive.`);
  return data;
}

async function resolveBatch(accountId: string, batchId?: string, classId?: string | null) {
  if (!batchId) return null;
  const { data, error } = await supabaseAdmin.from("batches")
    .select("id,class_id")
    .eq("account_id", accountId)
    .eq("id", batchId)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Selected batch does not exist or is inactive.");
  if (classId && data.class_id !== classId) throw new Error("Selected batch does not belong to the selected class.");
  return data;
}

async function saveParent(accountId: string, input: any, existingParentId?: string | null) {
  if (!input.parentName) return existingParentId || null;

  const values = {
    name: input.parentName,
    email: input.parentEmail || null,
    phone: input.parentPhone || null,
    occupation: input.parentOccupation || null,
    address: input.address || null
  };

  if (existingParentId) {
    const { error } = await supabaseAdmin.from("parents")
      .update(values).eq("id", existingParentId).eq("account_id", accountId);
    if (error) throw error;
    return existingParentId;
  }

  if (input.parentPhone) {
    const { data: existing } = await supabaseAdmin.from("parents")
      .select("id").eq("account_id", accountId)
      .eq("phone", input.parentPhone).eq("name", input.parentName).maybeSingle();
    if (existing?.id) return existing.id;
  }

  const { data, error } = await supabaseAdmin.from("parents")
    .insert({ account_id: accountId, ...values })
    .select("id").single();
  if (error) throw error;
  return data.id;
}

router.get("/", async (req, res) => {
  try {
    const accountId = req.auth!.accountId;
    const { data, error } = await supabaseAdmin.from("students")
      .select("*").eq("account_id", accountId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return res.json(await enrich(data || [], accountId));
  } catch (error: any) {
    console.error("List students:", error.message);
    return res.status(500).json({ error: "Could not load students." });
  }
});

router.post("/", async (req, res) => {
  try {
    const parsed = schema.safeParse(normalize(req.body));
    if (!parsed.success) return res.status(400).json({
      error: "Invalid student details.", details: parsed.error.flatten()
    });

    const input = parsed.data;
    const accountId = req.auth!.accountId;

    const { data: duplicate } = await supabaseAdmin.from("students")
      .select("id").eq("account_id", accountId)
      .eq("student_id", input.admissionNo).maybeSingle();
    if (duplicate) return res.status(409).json({ error: "Admission number already exists." });

    const classRow = await resolveClass(accountId, input.className);
    const batch = await resolveBatch(accountId, input.batchId || undefined, classRow?.id);
    if (input.siblingStudentId) {
      const { data: sibling } = await supabaseAdmin.from("students")
        .select("id").eq("id", input.siblingStudentId)
        .eq("account_id", accountId).maybeSingle();
      if (!sibling) return res.status(400).json({ error: "Selected sibling is not in your institution." });
    }

    const parentId = await saveParent(accountId, input);

    const record = {
      account_id: accountId,
      student_id: input.admissionNo,
      name: input.name,
      email: input.loginEmail || null,
      roll_no: input.rollNo || null,
      gender: input.gender || null,
      address: input.address || null,
      class_id: classRow?.id || null,
      batch_id: batch?.id || null,
      parent_id: parentId,
      profile_photo_url: input.avatar || null,
      status: (input.status || "Active").toLowerCase(),
      admission_date: input.admissionDate || null,
      date_of_birth: input.dob || null,
      section: input.section || null,
      blood_group: input.bloodGroup || null,
      emergency_contact: input.emergencyContact || null,
      total_fee: input.totalFee ?? 0,
      paid_fee: input.paidFee ?? 0,
      fee_status: (input.feeStatus || "Pending").toLowerCase(),
      attendance_rate: input.attendanceRate ?? 0,
      referral_source: input.referralSource || null,
      reference_name: input.referenceName || null,
      reference_phone: input.referencePhone || null,
      reference_relation: input.referenceRelation || null,
      has_sibling_enrolled: input.hasSiblingEnrolled ?? false,
      sibling_student_id: input.siblingStudentId || null,
      school_name: input.schoolName || null,
      school_standard: input.schoolStandard || null,
      school_division: input.schoolDivision || null,
      weekday_school_timing: input.weekdaySchoolTiming || null,
      saturday_school_timing: input.saturdaySchoolTiming || null,
      academic_level: input.academicLevel || null,
      school_marks: input.schoolMarks ?? null,
      school_marks_max: input.schoolMarksMax ?? null,
      admission_category: input.admissionCategory || "regular",
      subject_names: input.subjectNames || []
    };

    const { data: student, error } = await supabaseAdmin.from("students")
      .insert(record).select("*").single();
    if (error) throw error;

    const effectiveSubjectIds = await resolveStudentSubjectIds(
      accountId,
      input.subjectNames,
      input.subjectIds
    );

    if (effectiveSubjectIds?.length) {
      const { error: linkError } = await supabaseAdmin
        .from("student_subjects")
        .insert(
          effectiveSubjectIds.map((subjectId) => ({
            account_id: accountId,
            student_id: student.id,
            subject_id: subjectId,
          }))
        );

      if (linkError) throw linkError;
    }

    const result = await enrich([student], accountId);
    return res.status(201).json(result[0]);
  } catch (error: any) {
    console.error("Create student:", error.message);
    if (error.code === "23505") return res.status(409).json({ error: "Admission number already exists." });
    if (error.message?.startsWith("Class ") || error.message?.startsWith("Selected ")) {
      return res.status(400).json({ error: error.message });
    }
    return res.status(500).json({ error: "Could not save student to the database." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const accountId = req.auth!.accountId;
    const parsed = schema.partial().safeParse(normalize(req.body));
    if (!parsed.success) return res.status(400).json({ error: "Invalid student details." });

    const input = parsed.data;
    const { data: existing, error: findError } = await supabaseAdmin.from("students")
      .select("*").eq("id", req.params.id).eq("account_id", accountId).maybeSingle();
    if (findError) throw findError;
    if (!existing) return res.status(404).json({ error: "Student not found." });

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    const fields: Record<string, string> = {
      admissionNo: "student_id", name: "name", loginEmail: "email",
      rollNo: "roll_no", gender: "gender", address: "address",
      avatar: "profile_photo_url", admissionDate: "admission_date",
      dob: "date_of_birth", section: "section", bloodGroup: "blood_group",
      emergencyContact: "emergency_contact", totalFee: "total_fee",
      paidFee: "paid_fee", attendanceRate: "attendance_rate",
      referralSource: "referral_source",
      referenceName: "reference_name", referencePhone: "reference_phone",
      referenceRelation: "reference_relation", hasSiblingEnrolled: "has_sibling_enrolled",
      siblingStudentId: "sibling_student_id", schoolName: "school_name",
      schoolStandard: "school_standard", schoolDivision: "school_division",
      weekdaySchoolTiming: "weekday_school_timing",
      saturdaySchoolTiming: "saturday_school_timing",
      academicLevel: "academic_level",
      schoolMarks: "school_marks", schoolMarksMax: "school_marks_max",
      admissionCategory: "admission_category", subjectNames: "subject_names"
    };
    for (const [key, column] of Object.entries(fields)) {
      if ((input as any)[key] !== undefined) {
        const value = (input as any)[key];
        update[column] = value === "" ? null : value;
      }
    }
    if (input.status !== undefined) update.status = input.status.toLowerCase();
    if (input.feeStatus !== undefined) update.fee_status = input.feeStatus.toLowerCase();

    let classId = existing.class_id;
    if (input.className !== undefined) {
      const classRow = await resolveClass(accountId, input.className || undefined);
      classId = classRow?.id || null;
      update.class_id = classId;
    }

    if (input.batchId !== undefined) {
      const batch = await resolveBatch(accountId, input.batchId || undefined, classId);
      update.batch_id = batch?.id || null;
    }

    if (
      input.parentName !== undefined ||
      input.parentPhone !== undefined ||
      input.parentEmail !== undefined ||
      input.parentOccupation !== undefined ||
      input.address !== undefined
    ) {
      update.parent_id = await saveParent(
        accountId,
        {
          ...input,
          parentName: input.parentName ?? undefined,
        },
        existing.parent_id
      );
    }

    if (input.siblingStudentId) {
      const { data: sibling } = await supabaseAdmin.from("students")
        .select("id").eq("id", input.siblingStudentId)
        .eq("account_id", accountId).maybeSingle();
      if (!sibling) return res.status(400).json({ error: "Selected sibling is not in your institution." });
    }

    const { data: saved, error } = await supabaseAdmin
      .from("students")
      .update(update)
      .eq("id", req.params.id)
      .eq("account_id", accountId)
      .select("*")
      .single();

    if (error) throw error;

    if (!saved) {
      return res.status(404).json({
        error: "Student update was not saved."
      });
    }

    // Verify that the saved values match the submitted values.
    const verificationFields: Record<string, string> = {
      schoolStandard: "school_standard",
      schoolDivision: "school_division",
      weekdaySchoolTiming: "weekday_school_timing",
      saturdaySchoolTiming: "saturday_school_timing",
      academicLevel: "academic_level",
    };

    for (const [inputKey, databaseKey] of Object.entries(verificationFields)) {
      if ((input as any)[inputKey] !== undefined) {
        const expected = (input as any)[inputKey] || null;
        const actual = saved[databaseKey] || null;

        if (actual !== expected) {
          throw new Error(
            `Student ${databaseKey} was not persisted correctly.`
          );
        }
      }
    }

    if (
      input.subjectNames !== undefined ||
      input.subjectIds !== undefined
    ) {
      const effectiveSubjectIds = await resolveStudentSubjectIds(
        accountId,
        input.subjectNames,
        input.subjectIds
      );

      const { error: deleteError } = await supabaseAdmin
        .from("student_subjects")
        .delete()
        .eq("student_id", saved.id)
        .eq("account_id", accountId);

      if (deleteError) throw deleteError;

      if (effectiveSubjectIds?.length) {
        const { error: linkError } = await supabaseAdmin
          .from("student_subjects")
          .insert(
            effectiveSubjectIds.map((subjectId) => ({
              account_id: accountId,
              student_id: saved.id,
              subject_id: subjectId,
            }))
          );

        if (linkError) throw linkError;
      }
    }

    return res.json((await enrich([saved], accountId))[0]);
  } catch (error: any) {
    console.error("Update student:", error.message);
    if (error.code === "23505") return res.status(409).json({ error: "Admission number already exists." });
    if (error.message?.startsWith("Class ") || error.message?.startsWith("Selected ")) {
      return res.status(400).json({ error: error.message });
    }
    return res.status(500).json({ error: "Could not update student." });
  }
});

router.post("/:id/photo", async (req, res) => {
  try {
    const accountId = req.auth!.accountId;
    const studentId = req.params.id;

    const { data: student, error: studentError } =
      await supabaseAdmin
        .from("students")
        .select("id, profile_photo_url")
        .eq("id", studentId)
        .eq("account_id", accountId)
        .maybeSingle();

    if (studentError) throw studentError;

    if (!student) {
      return res.status(404).json({
        error: "Student not found."
      });
    }

    const { imageBase64, contentType } = req.body || {};

    const allowedTypes: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp"
    };

    if (!allowedTypes[contentType]) {
      return res.status(400).json({
        error: "Only JPG, PNG and WEBP images are allowed."
      });
    }

    if (
      typeof imageBase64 !== "string" ||
      !imageBase64 ||
      imageBase64.length > 7_000_000
    ) {
      return res.status(400).json({
        error: "Photo is required and must be smaller than 5 MB."
      });
    }

    const buffer = Buffer.from(imageBase64, "base64");

    if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
      return res.status(400).json({
        error: "Photo must be smaller than 5 MB."
      });
    }

    const extension = allowedTypes[contentType];

    const objectPath =
      `${accountId}/${studentId}/${randomUUID()}.${extension}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("student-photos")
      .upload(objectPath, buffer, {
        contentType,
        upsert: false
      });

    if (uploadError) throw uploadError;

    const { error: updateError } = await supabaseAdmin
      .from("students")
      .update({
        profile_photo_url: objectPath,
        updated_at: new Date().toISOString()
      })
      .eq("id", studentId)
      .eq("account_id", accountId);

    if (updateError) {
      await supabaseAdmin.storage
        .from("student-photos")
        .remove([objectPath]);

      throw updateError;
    }

    // Remove the previous Storage object after the new one is saved.
    const previousPath = student.profile_photo_url;

    if (
      previousPath &&
      !/^https?:\/\//i.test(previousPath)
    ) {
      await supabaseAdmin.storage
        .from("student-photos")
        .remove([previousPath]);
    }

    const photoUrl = await getStudentPhotoUrl(objectPath);

    return res.json({
      success: true,
      studentId,
      path: objectPath,
      profile_photo_url: photoUrl,
      avatar: photoUrl
    });

  } catch (error: any) {
    console.error("Student photo upload failed:", error.message);

    return res.status(500).json({
      error: "Could not upload student photo."
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from("students")
      .update({
        status: "inactive",
        updated_at: new Date().toISOString()
      })
      .eq("id", req.params.id)
      .eq("account_id", req.auth!.accountId)
      .neq("status", "inactive")
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Student not found." });

    return res.json({ message: "Student archived successfully." });
  } catch (error: any) {
    console.error("Archive student:", error.message);
    return res.status(500).json({ error: "Could not archive student." });
  }
});

export default router;