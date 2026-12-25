
import React, { useEffect, useState } from "react";

type FeedbackField = {
  id: string;
  type: string;
  label: string;
  required?: boolean;
  options?: string[];
};

type PublicForm = {
  id: string;
  title: string;
  description?: string | null;
  fields: FeedbackField[];
};

const API = "/api/parent-management";

const fieldClass =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export const PublicParentFeedbackPage: React.FC<{ token: string }> = ({
  token,
}) => {
  const [form, setForm] = useState<PublicForm | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const [parentPhone, setParentPhone] = useState("");
  const [rating, setRating] = useState("5");
  const [category, setCategory] = useState("Teaching and learning");
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let active = true;

    const loadForm = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API}/public/feedback/${encodeURIComponent(token)}`,
          {
            method: "GET",
            headers: { Accept: "application/json" },
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.error || "This feedback link is unavailable."
          );
        }

        if (!active) return;

        const loadedFields: FeedbackField[] = Array.isArray(data.fields)
          ? data.fields
          : [];

        setForm({
          id: data.id,
          title: data.title || "Parent Feedback",
          description: data.description || "",
          fields: loadedFields,
        });

        // Initialize every dynamic field.
        const initialAnswers: Record<string, string> = {};

        loadedFields.forEach((field) => {
          initialAnswers[field.id] = "";
        });

        setAnswers(initialAnswers);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load feedback form."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadForm();

    return () => {
      active = false;
    };
  }, [token]);

  const updateAnswer = (fieldId: string, value: string) => {
    setAnswers((previous) => ({
      ...previous,
      [fieldId]: value,
    }));
  };

  const getField = (label: string) =>
    form?.fields.find(
      (field) =>
        field.label.trim().toLowerCase() === label.toLowerCase()
    );

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!form) return;

    setError("");

    const parentNameField = getField("Parent Name");
    const studentNameField = getField("Student Name");
    const ratingField = getField("Rating");

    const parentName = parentNameField
      ? String(answers[parentNameField.id] || "").trim()
      : "";

    const studentName = studentNameField
      ? String(answers[studentNameField.id] || "").trim()
      : "";

    if (!parentName) {
      setError("Please enter the parent / guardian name.");
      return;
    }

    if (studentNameField && !studentName) {
      setError("Please enter the student name.");
      return;
    }

    // Map the dedicated visible rating to the dynamic Rating field.
    const finalAnswers = { ...answers };

    if (ratingField) {
      finalAnswers[ratingField.id] = rating;
    }

    // Keep the top-level fields and dynamic answers synchronized.
    const payload = {
      parent_name: parentName,
      parent_phone: parentPhone.trim(),
      rating: Number(rating),
      category,
      message: message.trim(),
      answers: finalAnswers,
    };

    try {
      setSaving(true);

      const response = await fetch(
        `${API}/public/feedback/${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || "Could not submit feedback."
        );
      }

      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not submit feedback."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6 text-sm text-slate-500">
        Loading feedback form...
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <section className="w-full max-w-lg rounded-3xl border border-emerald-100 bg-white p-8 text-center shadow-xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">
            ✓
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Thank you!
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Your feedback has been submitted successfully.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-600">
            Parent Connect
          </p>

          <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
            {form?.title || "Parent Feedback"}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {form?.description ||
              "Your feedback helps us improve our teaching, facilities, and student support."}
          </p>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {form ? (
          <form
            onSubmit={submit}
            className="space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-xl sm:p-8"
          >
            {/* Dynamic parent and student name fields */}
            {form.fields
              .filter((field) =>
                ["parent name", "student name"].includes(
                  field.label.trim().toLowerCase()
                )
              )
              .map((field) => (
                <label
                  key={field.id}
                  className="block text-sm font-semibold text-slate-700"
                >
                  {field.label}
                  {field.required ? " *" : ""}

                  <input
                    className={fieldClass}
                    type="text"
                    value={answers[field.id] || ""}
                    onChange={(e) =>
                      updateAnswer(field.id, e.target.value)
                    }
                    required={!!field.required}
                    maxLength={160}
                    placeholder={`Enter ${field.label.toLowerCase()}`}
                  />
                </label>
              ))}

            <label className="block text-sm font-semibold text-slate-700">
              Contact number

              <input
                className={fieldClass}
                value={parentPhone}
                onChange={(e) => setParentPhone(e.target.value)}
                maxLength={30}
                type="tel"
                placeholder="Enter contact number"
              />
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Overall rating *

              <select
                className={fieldClass}
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                required
              >
                <option value="5">5 – Excellent</option>
                <option value="4">4 – Very good</option>
                <option value="3">3 – Good</option>
                <option value="2">2 – Needs improvement</option>
                <option value="1">1 – Poor</option>
              </select>
            </label>

            <label className="block text-sm font-semibold text-slate-700">
              Feedback category *

              <select
                className={fieldClass}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                <option>Teaching and learning</option>
                <option>Student progress</option>
                <option>Communication</option>
                <option>Facilities and infrastructure</option>
                <option>Administration</option>
                <option>Safety and discipline</option>
                <option>Other</option>
              </select>
            </label>

            {/* Render any other configured fields */}
            {form.fields
              .filter(
                (field) =>
                  !["parent name", "student name", "rating"].includes(
                    field.label.trim().toLowerCase()
                  )
              )
              .map((field) => (
                <label
                  key={field.id}
                  className="block text-sm font-semibold text-slate-700"
                >
                  {field.label}
                  {field.required ? " *" : ""}

                  {field.type === "select" ? (
                    <select
                      className={fieldClass}
                      value={answers[field.id] || ""}
                      onChange={(e) =>
                        updateAnswer(field.id, e.target.value)
                      }
                      required={!!field.required}
                    >
                      <option value="">Select an option</option>
                      {(field.options || []).map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className={fieldClass}
                      type={
                        ["number", "email", "date"].includes(field.type)
                          ? field.type
                          : "text"
                      }
                      value={answers[field.id] || ""}
                      onChange={(e) =>
                        updateAnswer(field.id, e.target.value)
                      }
                      required={!!field.required}
                    />
                  )}
                </label>
              ))}

            <label className="block text-sm font-semibold text-slate-700">
              Your feedback *

              <textarea
                className={fieldClass}
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Please share your suggestions, concerns, or experience..."
                required
                maxLength={5000}
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-xl bg-blue-600 px-5 py-3 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Submitting..." : "Submit Feedback"}
            </button>

            <p className="text-center text-xs text-slate-400">
              Your response will be shared securely with the institution.
            </p>
          </form>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            {error || "This feedback link is unavailable."}
          </div>
        )}
      </div>
    </main>
  );
};
