
import React, { useEffect, useState } from "react";

type Field = {
  id: string;
  label: string;
  type: "text" | "textarea" | "number" | "email" | "date" | "select";
  required?: boolean;
  options?: string[];
};

type FormData = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  fields: Field[];
};

const API = "/api/parent-management";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500";

export const PublicParentAdmissionPage: React.FC<{
  type: "feedback" | "admission";
  token: string;
}> = ({ type, token }) => {
  const [form, setForm] = useState<FormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [answers, setAnswers] = useState<Record<string, any>>({});

  const [base, setBase] = useState({
    parent_name: "",
    parent_phone: "",
    student_name: "",
    phone: "",
    email: "",
    course_name: "",
    class_applied: "",
    rating: 5,
    category: "General",
    message: ""
  });

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const endpoint = type === "feedback" ? "feedback" : "admission";
        const response = await fetch(`${API}/public/${endpoint}/${token}`);
        const data = await response.json();

        if (!response.ok) throw new Error(data.error || "Form unavailable.");

        if (active) setForm(data);
      } catch (e: any) {
        if (active) setError(e.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();
    return () => { active = false; };
  }, [type, token]);

  const setAnswer = (id: string, value: any) => {
    setAnswers((old) => ({ ...old, [id]: value }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    try {
      const endpoint = type === "feedback" ? "feedback" : "admission";

      const payload = type === "feedback"
        ? {
            parent_name: base.parent_name,
            parent_phone: base.parent_phone,
            rating: Number(base.rating),
            category: base.category,
            message: base.message,
            answers
          }
        : {
            student_name: base.student_name,
            parent_name: base.parent_name,
            phone: base.phone,
            email: base.email,
            course_name: base.course_name,
            class_applied: base.class_applied,
            answers
          };

      const response = await fetch(`${API}/public/${endpoint}/${token}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Submission failed.");

      setSuccess(data.message || "Submitted successfully.");
      setBase({
        parent_name: "",
        parent_phone: "",
        student_name: "",
        phone: "",
        email: "",
        course_name: "",
        class_applied: "",
        rating: 5,
        category: "General",
        message: ""
      });
      setAnswers({});
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center">Loading form...</div>;
  }

  if (error && !form) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold">Form unavailable</h1>
          <p className="mt-2 text-sm text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!form) return null;

  const renderField = (field: Field) => (
    <label key={field.id} className="block text-sm font-semibold text-slate-700">
      {field.label} {field.required && <span className="text-red-500">*</span>}

      {field.type === "textarea" ? (
        <textarea className={`${inputClass} mt-2`} rows={4}
          required={field.required}
          value={answers[field.id] || ""}
          onChange={(e) => setAnswer(field.id, e.target.value)} />
      ) : field.type === "select" ? (
        <select className={`${inputClass} mt-2`}
          required={field.required}
          value={answers[field.id] || ""}
          onChange={(e) => setAnswer(field.id, e.target.value)}>
          <option value="">Select an option</option>
          {(field.options || []).map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : (
        <input className={`${inputClass} mt-2`}
          type={field.type}
          required={field.required}
          value={answers[field.id] || ""}
          onChange={(e) => setAnswer(field.id, e.target.value)} />
      )}
    </label>
  );

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl text-white">
            {type === "feedback" ? "💬" : "🎓"}
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
            {type === "feedback" ? "Parent Feedback" : "Admission Application"}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{form.title}</h1>
          {form.description && (
            <p className="mt-2 text-sm text-slate-500">{form.description}</p>
          )}
        </div>

        <form onSubmit={submit} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {success && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}

          {type === "feedback" ? (
            <>
              <label className="block text-sm font-semibold">Parent name *
                <input className={`${inputClass} mt-2`} required value={base.parent_name}
                  onChange={(e) => setBase({ ...base, parent_name: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Parent phone
                <input className={`${inputClass} mt-2`} value={base.parent_phone}
                  onChange={(e) => setBase({ ...base, parent_phone: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Rating
                <select className={`${inputClass} mt-2`} value={base.rating}
                  onChange={(e) => setBase({ ...base, rating: Number(e.target.value) })}>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} / 5</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-semibold">Feedback category
                <select className={`${inputClass} mt-2`} value={base.category}
                  onChange={(e) => setBase({ ...base, category: e.target.value })}>
                  <option>General</option>
                  <option>Teaching</option>
                  <option>Academics</option>
                  <option>Facilities</option>
                  <option>Staff</option>
                  <option>Communication</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="block text-sm font-semibold">Message
                <textarea className={`${inputClass} mt-2`} rows={4}
                  value={base.message}
                  onChange={(e) => setBase({ ...base, message: e.target.value })} />
              </label>
            </>
          ) : (
            <>
              <label className="block text-sm font-semibold">Student name *
                <input className={`${inputClass} mt-2`} required value={base.student_name}
                  onChange={(e) => setBase({ ...base, student_name: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Parent name *
                <input className={`${inputClass} mt-2`} required value={base.parent_name}
                  onChange={(e) => setBase({ ...base, parent_name: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Contact number *
                <input className={`${inputClass} mt-2`} required value={base.phone}
                  onChange={(e) => setBase({ ...base, phone: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Email
                <input className={`${inputClass} mt-2`} type="email" value={base.email}
                  onChange={(e) => setBase({ ...base, email: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Course
                <input className={`${inputClass} mt-2`} value={base.course_name}
                  onChange={(e) => setBase({ ...base, course_name: e.target.value })} />
              </label>

              <label className="block text-sm font-semibold">Class applying for
                <input className={`${inputClass} mt-2`} value={base.class_applied}
                  onChange={(e) => setBase({ ...base, class_applied: e.target.value })} />
              </label>
            </>
          )}

          {form.fields?.length > 0 && (
            <>
              <div className="border-t pt-5">
                <h2 className="mb-4 font-bold">Additional information</h2>
                <div className="space-y-4">{form.fields.map(renderField)}</div>
              </div>
            </>
          )}

          <button disabled={submitting}
            className="w-full rounded-xl bg-blue-600 px-5 py-3.5 font-bold text-white hover:bg-blue-700 disabled:opacity-50">
            {submitting ? "Submitting..." : type === "feedback" ? "Submit Feedback" : "Submit Admission Application"}
          </button>

          <p className="text-center text-xs text-slate-400">
            Your information will be submitted securely to the institution.
          </p>
        </form>
      </div>
    </div>
  );
};
