import { Router } from "express";
import { supabaseAdmin } from "../config/supabase";
import { requireAuth } from "../middleware/requireAuth";

const router = Router();

router.use(requireAuth);

const getAccountId = (req: any) => req.auth.accountId;

function normalizeClass(row: any, totalStudents = 0) {
  return {
    id: row.id,
    name: row.name,
    grade: row.grade || row.name,
    sections: [row.section || "A"],
    section: row.section || "A",
    totalStudents,
    capacity: row.capacity ?? 40,
    classTeacher: row.class_teacher || "",
    roomNo: row.room_no || "",
  };
}

// GET all classes with actual enrolled student counts.
router.get("/", async (req, res) => {
  try {
    const accountId = getAccountId(req);

    const { data: classes, error } = await supabaseAdmin
      .from("classes")
      .select("*")
      .eq("account_id", accountId)
      .eq("status", "active")
      .order("grade")
      .order("section");

    if (error) throw error;

    const { data: students, error: studentError } =
      await supabaseAdmin
        .from("students")
        .select("class_id, section")
        .eq("account_id", accountId)
        .eq("status", "active");

    if (studentError) throw studentError;

    const result = (classes || []).map((cls) => {
      const count = (students || []).filter(
        (student) =>
          student.class_id === cls.id &&
          (student.section || "A") === (cls.section || "A")
      ).length;

      return normalizeClass(cls, count);
    });

    return res.json(result);
  } catch (error: any) {
    console.error("Load classes:", error.message);
    return res.status(500).json({
      error: "Could not load classes.",
    });
  }
});

// CREATE class.
router.post("/", async (req, res) => {
  try {
    const accountId = getAccountId(req);

    const {
      grade,
      section,
      capacity,
      class_teacher,
      room_no,
    } = req.body;

    if (!grade || !section) {
      return res.status(400).json({
        error: "Class name and division are required.",
      });
    }

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity <= 0
    ) {
      return res.status(400).json({
        error: "Capacity must be a positive whole number.",
      });
    }

    const normalizedGrade = String(grade).trim();
    const normalizedSection = String(section).trim().toUpperCase();
    const name = `${normalizedGrade} - ${normalizedSection}`;

    const { data, error } = await supabaseAdmin
      .from("classes")
      .insert({
        account_id: accountId,
        name,
        grade: normalizedGrade,
        section: normalizedSection,
        capacity: parsedCapacity,
        class_teacher: String(class_teacher || "").trim(),
        room_no: String(room_no || "").trim(),
        description: "",
        status: "active",
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          error: "This class division already exists.",
        });
      }
      throw error;
    }

    return res.status(201).json(normalizeClass(data, 0));
  } catch (error: any) {
    console.error("Create class:", error.message);
    return res.status(500).json({
      error: "Could not create class.",
    });
  }
});

// UPDATE class.
router.put("/:id", async (req, res) => {
  try {
    const accountId = getAccountId(req);
    const { id } = req.params;

    const {
      grade,
      section,
      capacity,
      class_teacher,
      room_no,
    } = req.body;

    if (!grade || !section) {
      return res.status(400).json({
        error: "Class name and division are required.",
      });
    }

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity <= 0
    ) {
      return res.status(400).json({
        error: "Capacity must be a positive whole number.",
      });
    }

    const normalizedGrade = String(grade).trim();
    const normalizedSection = String(section).trim().toUpperCase();
    const name = `${normalizedGrade} - ${normalizedSection}`;

    const { data: existing, error: existingError } =
      await supabaseAdmin
        .from("classes")
        .select("id")
        .eq("id", id)
        .eq("account_id", accountId)
        .maybeSingle();

    if (existingError) throw existingError;

    if (!existing) {
      return res.status(404).json({
        error: "Class not found.",
      });
    }

    const { count, error: countError } = await supabaseAdmin
      .from("students")
      .select("id", { count: "exact", head: true })
      .eq("account_id", accountId)
      .eq("class_id", id)
      .eq("status", "active");

    if (countError) throw countError;

    const enrolledCount = count || 0;

    const { data: previousClass, error: previousClassError } =
      await supabaseAdmin
        .from("classes")
        .select("grade, section")
        .eq("id", id)
        .eq("account_id", accountId)
        .single();

    if (previousClassError) throw previousClassError;

    if (
      enrolledCount > 0 &&
      (
        previousClass.grade !== normalizedGrade ||
        previousClass.section !== normalizedSection
      )
    ) {
      return res.status(400).json({
        error: "Cannot change class or division while students are enrolled. Transfer students first.",
      });
    }

    if (parsedCapacity < enrolledCount) {
      return res.status(400).json({
        error: `Capacity cannot be less than current enrollment (${enrolledCount}).`,
      });
    }

    const { data, error } = await supabaseAdmin
      .from("classes")
      .update({
        name,
        grade: normalizedGrade,
        section: normalizedSection,
        capacity: parsedCapacity,
        class_teacher: String(class_teacher || "").trim(),
        room_no: String(room_no || "").trim(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("account_id", accountId)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          error: "This class division already exists.",
        });
      }
      throw error;
    }

    const { count: total, error: studentError } =
      await supabaseAdmin
        .from("students")
        .select("id", { count: "exact", head: true })
        .eq("account_id", accountId)
        .eq("class_id", id)
        .eq("section", normalizedSection)
        .eq("status", "active");

    if (studentError) throw studentError;

    return res.json(normalizeClass(data, total || 0));
  } catch (error: any) {
    console.error("Update class:", error.message);
    return res.status(500).json({
      error: "Could not update class.",
    });
  }
});

export default router;
