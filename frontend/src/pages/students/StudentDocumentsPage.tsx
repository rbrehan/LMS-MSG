import React, { useState } from 'react';
import { FileText, Download, Eye, Upload, CheckCircle2, Trash2, X, Plus, Filter } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Select } from '../../components/ui';

export const StudentDocumentsPage: React.FC = () => {
  const { documents, students, addDocument, verifyDocument, deleteDocument, showToast } = useApp();
  const [docFilter, setDocFilter] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [docType, setDocType] = useState('Identity');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const filtered = docFilter === 'All' ? documents : documents.filter(d => d.docType === docFilter);

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Title Required', 'Please enter a valid document title.', 'warning');
      return;
    }
    if (!selectedFile) {
      showToast('File Required', 'Please select a document file.', 'warning');
      return;
    }

    const matchedStudent = students.find(s => s.id === studentId);
    const studentName = matchedStudent?.name || 'Enrolled Student';
    let url: string | undefined;
    if (selectedFile.size < 1.5 * 1024 * 1024) {
      url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read the selected file.'));
        reader.readAsDataURL(selectedFile);
      });
    }

    await addDocument({
      title: title.trim(),
      studentId: studentId || (students[0]?.id ?? ''),
      studentName,
      docType,
      size: `${(selectedFile.size / 1024).toFixed(1)} KB`,
      status: 'Pending Review',
      uploadDate: new Date().toISOString().slice(0, 10),
      ...(url ? { url } : {}),
    });

    setTitle('');
    setSelectedFile(null);
    setIsModalOpen(false);
  };

  const handleDownload = (docTitle: string) => {
    showToast('Download Initiated', `Preparing secure copy of ${docTitle}...`, 'info');
  };

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:p-5">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-800 dark:text-white sm:text-lg">
            Student Document Repository
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live archive for identification proofs, academic transcripts, and verification records
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 sm:w-auto"
          id="open-upload-doc-modal-btn"
        >
          <Upload className="h-4 w-4 shrink-0" />
          <span>Upload Document</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Filter by Type:
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Identity', 'Academic', 'Medical', 'Certificate'].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setDocFilter(cat)}
                className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  docFilter === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
        <span className="text-xs font-medium text-slate-400">
          Total Documents:{' '}
          <strong className="text-slate-800 dark:text-white">{filtered.length}</strong>
        </span>
      </div>

      {/* Documents Table or Empty State */}
      <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center sm:py-16">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 dark:bg-blue-950/40">
              <FileText className="h-7 w-7" />
            </div>
            <h3 className="text-base font-bold text-slate-800 dark:text-white">
              No Documents Uploaded
            </h3>
            <p className="mx-auto mb-5 mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              All dummy files have been cleared. As new students are registered, attach live ID proofs and certificates here.
            </p>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700 sm:w-auto"
            >
              <Plus className="h-4 w-4" />
              <span>Attach First Document</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Document Title</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Student Name</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Type</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Upload Date</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Status</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map(doc => (
                  <tr
                    key={doc.id}
                    className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-blue-600" />
                        <div className="min-w-0">
                          <span className="block break-words font-bold text-slate-800 dark:text-white">
                            {doc.title}
                          </span>
                          <span className="block text-[10px] text-slate-400">{doc.size}</span>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-semibold text-slate-700 dark:text-slate-300">
                      {doc.studentName}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {doc.docType}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-slate-500 dark:text-slate-400">
                      {doc.uploadDate}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <button
                        type="button"
                        onClick={() => verifyDocument(doc.id)}
                        title="Click to toggle verification"
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          doc.status === 'Verified'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>{doc.status}</span>
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5 sm:gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownload(doc.title)}
                          className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Download Document"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => showToast('Document Preview', `Displaying ${doc.title}`, 'info')}
                          className="cursor-pointer rounded-lg p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                          title="View Document"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDocument(doc.id)}
                          className="cursor-pointer rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Delete Document"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Document Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs animate-in fade-in duration-200 sm:p-4">
          <div className="max-h-[90vh] w-full max-w-md space-y-5 overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/50">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Attach Document
                  </h3>
                  <p className="text-xs text-slate-400">
                    Save live document to student repository
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Identity Proof / Birth Certificate"
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Select Enrolled Student
                </label>
                {students.length > 0 ? (
                  <Select
                    value={studentId}
                    onChange={setStudentId}
                    className="w-full"
                    options={students.map(s => ({
                      value: s.id,
                      label: `${s.name} (${s.admissionNo || s.id}) - ${s.className}`,
                    }))}
                  />
                ) : (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-400">
                    No students currently added. The document will be saved under general student records.
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <Select
                  label="Document Classification"
                  value={docType}
                  onChange={setDocType}
                  className="w-full"
                  options={[
                    { value: 'Identity', label: 'Identity (Gov ID / Passport / Birth Certificate)' },
                    { value: 'Academic', label: 'Academic (Transfer Certificate / Marksheets)' },
                    { value: 'Medical', label: 'Medical (Fitness Certificate / Immunization)' },
                    { value: 'Certificate', label: 'Certificate (Sports / Extracurricular)' },
                  ]}
                />
              </div>

              <div className="min-w-0">
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Document File *
                </label>
                <input
                  type="file"
                  required
                  onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                />
                <p className="mt-1 text-[10px] text-slate-400">
                  Files under 1.5 MB are stored with content; larger files retain metadata only.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 cursor-pointer rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 cursor-pointer rounded-xl bg-blue-600 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-700"
                >
                  Save Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};