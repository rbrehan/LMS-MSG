import React, { useMemo, useState } from 'react';
import { Users, Search, MapPin, Phone, Mail, GraduationCap, Filter } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { EmptyState, PageHeader, Select } from '../../components/ui';

export const ParentsListPage: React.FC = () => {
  const { parents } = useApp();
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('All');

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return parents.filter(parent => {
      const children = parent.children || [];

      const matchesClass =
        classFilter === 'All' ||
        children.some(
          child => (child.className || '').trim().toLowerCase() === classFilter.toLowerCase()
        );

      if (!matchesClass) return false;

      if (!query) return true;

      return (
        (parent.name || '').toLowerCase().includes(query) ||
        (parent.phone || '').toLowerCase().includes(query) ||
        (parent.email || '').toLowerCase().includes(query) ||
        (parent.occupation || '').toLowerCase().includes(query) ||
        (parent.address || '').toLowerCase().includes(query) ||
        children.some(child =>
          (child.studentName || '').toLowerCase().includes(query) ||
          (child.className || '').toLowerCase().includes(query) ||
          (child.section || '').toLowerCase().includes(query)
        )
      );
    });
  }, [parents, search, classFilter]);

  const getInitials = (name: string) => {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase() || 'P';
  };

  return (
    <div className="space-y-6 min-w-0">

      {/* Page Header */}
      <PageHeader
        title="Parents & Guardians"
        description="Manage and view all registered parents, guardians and their linked students."
      />

      {/* Search, Filter and Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 sm:p-5">

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

          {/* Search and Class Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full md:flex-1">

            {/* Search */}
            <div className="relative w-full sm:max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />

              <input
                type="text"
                placeholder="Search guardian, phone, email, child..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition-all"
              />
            </div>

            {/* Class Filter */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 shrink-0">
                <Filter className="w-3.5 h-3.5 text-blue-600" />
                <span>Class:</span>
              </div>
              <Select
                value={classFilter}
                onChange={setClassFilter}
                size="sm"
                className="w-full sm:w-36"
                options={[
                  { value: 'All', label: 'All Classes' },
                  { value: 'Class 1', label: 'Class 1' },
                  { value: 'Class 2', label: 'Class 2' },
                  { value: 'Class 3', label: 'Class 3' },
                  { value: 'Class 4', label: 'Class 4' },
                  { value: 'Class 5', label: 'Class 5' },
                  { value: 'Class 6', label: 'Class 6' },
                  { value: 'Class 7', label: 'Class 7' },
                  { value: 'Class 8', label: 'Class 8' },
                  { value: 'Class 9', label: 'Class 9' },
                  { value: 'Class 10', label: 'Class 10' },
                ]}
              />
            </div>

          </div>

          {/* Total Count */}
          <div className="flex items-center gap-2 text-sm text-slate-500 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>

            <div>
              <p className="text-xs text-slate-400 font-medium">
                Total Guardians
              </p>
              <p className="font-bold text-slate-800">
                {filtered.length} of {parents.length}
              </p>
            </div>
          </div>

        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-7 h-7" />}
          title={
            parents.length === 0
              ? "No parents or guardians found"
              : "No matching guardians found"
          }
          description={
            parents.length === 0
              ? "Parent records will appear here after registration or when linked to students."
              : "Try searching with another guardian name, phone number, email, student name or changing the class filter."
          }
        />
      ) : (
        <>
          {/* Desktop / Tablet Table */}
          <div className="hidden lg:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">

                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-slate-500 font-bold uppercase tracking-wider">

                    <th className="py-4 px-5 w-16 text-center">
                      Sr. No.
                    </th>

                    <th className="py-4 px-4 min-w-[190px]">
                      Guardian Name
                    </th>

                    <th className="py-4 px-4 min-w-[190px]">
                      Phone & Email
                    </th>

                    <th className="py-4 px-4 min-w-[200px]">
                      Children / Wards
                    </th>

                    <th className="py-4 px-4 min-w-[130px]">
                      Occupation
                    </th>

                    <th className="py-4 px-4 min-w-[180px]">
                      Location
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">

                  {filtered.map((parent, index) => (
                    <tr
                      key={parent.id}
                      className="hover:bg-blue-50/40 transition-colors"
                    >

                      {/* Serial Number */}
                      <td className="py-4 px-5 text-center">
                        <span className="font-semibold text-slate-500">
                          {index + 1}
                        </span>
                      </td>

                      {/* Guardian Name */}
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">

                          <div className="w-10 h-10 shrink-0 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm">
                            {getInitials(parent.name || '')}
                          </div>

                          <div className="min-w-0">
                            <p className="font-bold text-slate-800 text-sm">
                              {parent.name || 'Not provided'}
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Guardian
                            </p>
                          </div>

                        </div>
                      </td>

                      {/* Phone and Email */}
                      <td className="py-4 px-4">
                        <div className="space-y-2">

                          <div className="flex items-center gap-2 text-slate-700">
                            <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold">
                              {parent.phone || 'Not provided'}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 text-slate-400">
                            <Mail className="w-3.5 h-3.5 shrink-0" />
                            <span className="break-all">
                              {parent.email || 'Not provided'}
                            </span>
                          </div>

                        </div>
                      </td>

                      {/* Children */}
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1.5">

                          {(parent.children || []).length > 0 ? (
                            parent.children.map(child => (
                              <span
                                key={child.studentId}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold text-[11px]"
                              >
                                <GraduationCap className="w-3 h-3" />
                                {child.studentName}
                                <span className="text-blue-400">
                                  ({child.className || 'N/A'})
                                </span>
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 italic">
                              No children linked
                            </span>
                          )}

                        </div>
                      </td>

                      {/* Occupation */}
                      <td className="py-4 px-4">
                        <span className="text-slate-600 font-medium">
                          {parent.occupation || 'Not provided'}
                        </span>
                      </td>

                      {/* Location */}
                      <td className="py-4 px-4">
                        <div className="flex items-start gap-2 text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">
                            {parent.address || 'Not provided'}
                          </span>
                        </div>
                      </td>

                    </tr>
                  ))}

                </tbody>
              </table>
            </div>

            {/* Table Footer */}
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex justify-between items-center">
              <p className="text-xs text-slate-500">
                Showing <span className="font-bold text-slate-700">{filtered.length}</span> guardians
              </p>

              <p className="text-[11px] text-slate-400">
                Campus LMS • Parents Directory
              </p>
            </div>

          </div>

          {/* Mobile / Small Tablet Cards */}
          <div className="lg:hidden space-y-4">

            {filtered.map((parent, index) => (
              <div
                key={parent.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
              >

                {/* Guardian Header */}
                <div className="p-4 flex items-center gap-3 border-b border-slate-100">

                  <div className="w-11 h-11 shrink-0 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center">
                    {getInitials(parent.name || '')}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-slate-800">
                      {parent.name || 'Not provided'}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Guardian #{index + 1}
                    </p>
                  </div>

                  <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg">
                    #{index + 1}
                  </span>

                </div>

                {/* Guardian Details */}
                <div className="p-4 space-y-4">

                  {/* Phone */}
                  <div className="flex items-start gap-3">
                    <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400 font-medium mb-1">
                        Phone
                      </p>
                      <p className="text-xs text-slate-700 font-semibold break-all">
                        {parent.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400 font-medium mb-1">
                        Email
                      </p>
                      <p className="text-xs text-slate-700 break-all">
                        {parent.email || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {/* Children */}
                  <div className="flex items-start gap-3">
                    <GraduationCap className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-slate-400 font-medium mb-2">
                        Children / Wards
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {(parent.children || []).length > 0 ? (
                          parent.children.map(child => (
                            <span
                              key={child.studentId}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-semibold"
                            >
                              {child.studentName} ({child.className || 'N/A'})
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">
                            No children linked
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Occupation */}
                  <div className="flex items-start gap-3">
                    <Users className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] text-slate-400 font-medium mb-1">
                        Occupation
                      </p>
                      <p className="text-xs text-slate-700 font-semibold">
                        {parent.occupation || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {/* Location */}
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-400 font-medium mb-1">
                        Location
                      </p>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {parent.address || 'Not provided'}
                      </p>
                    </div>
                  </div>

                </div>

              </div>
            ))}

            {/* Mobile Footer */}
            <div className="text-center py-2">
              <p className="text-xs text-slate-400">
                Showing {filtered.length} of {parents.length} guardians
              </p>
            </div>

          </div>
        </>
      )}

    </div>
  );
};