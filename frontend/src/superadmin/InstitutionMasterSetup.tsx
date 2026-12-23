import React, { useState } from 'react';
import {
  Building2,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  MapPin,
  Award,
  Layers,
  DollarSign
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { InstitutionConfig } from '../types';
import { Select } from '../components/ui';

export const InstitutionMasterSetup: React.FC = () => {
  const { institutionConfig, setInstitutionConfig, showToast } = useApp();

  const [formData, setFormData] = useState<InstitutionConfig>(institutionConfig);
  const [newBranch, setNewBranch] = useState({
    name: '',
    code: '',
    city: '',
    principalName: ''
  });
  const [showAddBranch, setShowAddBranch] = useState(false);

  const handleSaveMaster = (e: React.FormEvent) => {
    e.preventDefault();
    setInstitutionConfig(formData);
    showToast('Institution Master Updated', 'School configuration has been saved and synced to the backend.', 'success');
  };

  const handleAddBranch = () => {
    if (!newBranch.name.trim() || !newBranch.code.trim()) {
      showToast('Missing Details', 'Branch name and code are required.', 'warning');
      return;
    }

    const branchObj = {
      id: `br-${Date.now()}`,
      name: newBranch.name,
      code: newBranch.code,
      city: newBranch.city || 'Delhi NCR',
      principalName: newBranch.principalName || 'Head of Branch',
      isMain: false
    };

    setFormData(prev => ({
      ...prev,
      branches: [...prev.branches, branchObj]
    }));

    setNewBranch({ name: '', code: '', city: '', principalName: '' });
    setShowAddBranch(false);
    showToast('Branch Added', `${branchObj.name} registered under institution hierarchy.`, 'success');
  };

  const handleRemoveBranch = (id: string, name: string) => {
    if (formData.branches.length <= 1) {
      showToast('Action Disallowed', 'At least one main campus branch must exist.', 'danger');
      return;
    }
    setFormData(prev => ({
      ...prev,
      branches: prev.branches.filter(b => b.id !== id)
    }));
    showToast('Branch Removed', `${name} has been detached.`, 'warning');
  };

  return (
    <div className="min-w-0 space-y-4 pb-8 sm:space-y-6 sm:pb-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Building2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <h1 className="break-words text-xl font-extrabold text-slate-900 dark:text-white sm:text-2xl">
              Institution Master Configuration
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Global school identity, CBSE/State affiliation codes, multi-campus hierarchy, and localized currency rules.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveMaster}
          className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-600/30 transition-all hover:bg-emerald-700 sm:w-auto"
        >
          <Save className="h-4 w-4 shrink-0" />
          <span>Save Master Profile</span>
        </button>
      </div>

      <form onSubmit={handleSaveMaster} className="min-w-0 space-y-4 sm:space-y-6">
        {/* Basic Institution Identity */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Award className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
              <span>Official Institutional Identity</span>
            </h2>
            <span className="inline-flex w-fit shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              CBSE Recognized
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                School / Institution Legal Name *
              </label>
              <input
                type="text"
                required
                value={formData.schoolName}
                onChange={e => setFormData({ ...formData, schoolName: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Institution Unique Code
              </label>
              <input
                type="text"
                value={formData.schoolCode}
                onChange={e => setFormData({ ...formData, schoolCode: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Motto / Tagline
              </label>
              <input
                type="text"
                value={formData.tagline}
                onChange={e => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Affiliation / Registration No.
              </label>
              <input
                type="text"
                value={formData.affiliationNo}
                onChange={e => setFormData({ ...formData, affiliationNo: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Education Board
              </label>
              <input
                type="text"
                value={formData.board}
                onChange={e => setFormData({ ...formData, board: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Official Website
              </label>
              <input
                type="text"
                value={formData.website}
                onChange={e => setFormData({ ...formData, website: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Contact & Location Details */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <MapPin className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>Official Communication & Headquarter Address</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Central Admin Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={e => setFormData({ ...formData, email: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Primary Helpdesk Phone
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Alternate / Emergency Hotline
              </label>
              <input
                type="text"
                value={formData.alternatePhone}
                onChange={e => setFormData({ ...formData, alternatePhone: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0 sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Complete Postal Address
              </label>
              <textarea
                rows={2}
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Multi-Campus Branches Hierarchy */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Layers className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                <span>Multi-Campus Branches Hierarchy</span>
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Manage centralized operations across primary and satellite campuses.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddBranch(!showAddBranch)}
              className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-800 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 sm:w-auto sm:py-1.5"
            >
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span>Add Branch</span>
            </button>
          </div>

          {showAddBranch && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <h4 className="text-xs font-bold text-slate-800 dark:text-white">
                Register New Satellite Campus Branch
              </h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  placeholder="Branch Name (e.g. Apex South Campus)"
                  value={newBranch.name}
                  onChange={e => setNewBranch({ ...newBranch, name: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Branch Code (e.g. AIPS-SOU)"
                  value={newBranch.code}
                  onChange={e => setNewBranch({ ...newBranch, code: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs uppercase dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="City / Region"
                  value={newBranch.city}
                  onChange={e => setNewBranch({ ...newBranch, city: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Branch Principal / Head"
                  value={newBranch.principalName}
                  onChange={e => setNewBranch({ ...newBranch, principalName: e.target.value })}
                  className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddBranch(false)}
                  className="cursor-pointer rounded-lg px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 sm:py-1.5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddBranch}
                  className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 sm:py-1.5"
                >
                  Confirm Branch
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {formData.branches.map(branch => (
              <div
                key={branch.id}
                className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="break-words text-sm font-bold text-slate-900 dark:text-white">
                      {branch.name}
                    </span>
                    {branch.isMain && (
                      <span className="shrink-0 rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-extrabold text-blue-800 dark:bg-blue-950/60 dark:text-blue-300">
                        MAIN CAMPUS
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 break-words text-xs text-slate-500 dark:text-slate-400">
                    Code: <span className="font-mono font-bold text-slate-700 dark:text-slate-200">{branch.code}</span> • City: {branch.city}
                  </p>
                  <p className="mt-0.5 break-words text-[11px] text-slate-400">
                    Head: {branch.principalName}
                  </p>
                </div>

                {!branch.isMain && (
                  <button
                    type="button"
                    onClick={() => handleRemoveBranch(branch.id, branch.name)}
                    className="shrink-0 cursor-pointer rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    title="Remove Branch"
                    aria-label={`Remove ${branch.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Currency, Timezone & Fiscal Year */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <DollarSign className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>Fiscal Year, Currency & Localization</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0">
              <Select
                label="Active Academic Year"
                value={formData.academicYear}
                onChange={(v) => setFormData({ ...formData, academicYear: v })}
                className="w-full"
                options={[
                  { value: '2026-2027', label: '2026–2027 (Active)' },
                  { value: '2027-2028', label: '2027–2028' },
                  { value: '2028-2029', label: '2028–2029' },
                ]}
              />
            </div>

            <div className="min-w-0">
              <Select
                label="System Currency"
                value={formData.currency}
                onChange={(v) => setFormData({
                  ...formData,
                  currency: v,
                  currencySymbol: v === 'INR' ? '₹' : '$',
                })}
                className="w-full"
                options={[
                  { value: 'INR', label: 'Indian Rupee (INR - ₹)' },
                  { value: 'USD', label: 'US Dollar (USD - $)' },
                  { value: 'GBP', label: 'British Pound (GBP - £)' },
                  { value: 'EUR', label: 'Euro (EUR - €)' },
                  { value: 'AED', label: 'UAE Dirham (AED - د.إ)' },
                ]}
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                GSTIN / Tax ID
              </label>
              <input
                type="text"
                value={formData.taxRegistrationNo}
                onChange={e => setFormData({ ...formData, taxRegistrationNo: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                System Timezone
              </label>
              <input
                type="text"
                value={formData.timezone}
                onChange={e => setFormData({ ...formData, timezone: e.target.value })}
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Bottom Save Bar */}
        <div className="flex items-center justify-end pt-2">
          <button
            type="submit"
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-600/30 transition-all hover:bg-emerald-700 sm:w-auto"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Save & Apply Master Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};