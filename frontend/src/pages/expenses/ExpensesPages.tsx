import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, PageHeader, Select } from '../../components/ui';
import { AddExpenseModal } from '../../components/modals/AddExpenseModal';
import type { ExpenseItem } from '../../types';

export const ExpenseListPage: React.FC = () => {
  const {
    expenses,
    showToast,
    deleteExpense,
    currentUser,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);

  const isAdmin = ['admin', 'principal', 'superadmin']
    .includes(String(currentUser?.role || '').toLowerCase());

  const categories = useMemo(
    () => ['All', ...new Set(expenses.map(e => e.category).filter(Boolean))],
    [expenses]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return expenses.filter(e => {
      const matchesCategory =
        categoryFilter === 'All' || e.category === categoryFilter;

      const matchesStatus =
        statusFilter === 'All' || e.status === statusFilter;

      const matchesSearch =
        !query ||
        e.title.toLowerCase().includes(query) ||
        (e.vendor || '').toLowerCase().includes(query) ||
        e.category.toLowerCase().includes(query) ||
        e.receiptNo.toLowerCase().includes(query);

      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [expenses, categoryFilter, statusFilter, search]);

  const totalSpent = expenses.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0
  );

  const paidTotal = expenses
    .filter(e => e.status === 'Paid')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const pendingTotal = expenses
    .filter(e => e.status === 'Pending')
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const categoryTotals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + Number(e.amount || 0);
    return acc;
  }, {} as Record<string, number>);

  const highestCategory =
    Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

  const handleDelete = async (expense: ExpenseItem) => {
    if (!isAdmin) {
      showToast('Access Restricted', 'Only administrators can delete expense records.', 'warning');
      return;
    }

    if (!window.confirm(
      `Delete expense "${expense.title}" (${expense.receiptNo})?`
    )) return;

    await deleteExpense(expense.id);
  };

  const exportCSV = () => {
    const headers = [
      'Sr. No.',
      'Receipt Number',
      'Title',
      'Category',
      'Vendor',
      'Date',
      'Payment Mode',
      'Amount',
      'Status',
    ];

    const rows = filtered.map((e, index) => [
      index + 1,
      e.receiptNo,
      e.title,
      e.category,
      e.vendor || e.paidTo,
      e.date,
      e.paymentMode,
      e.amount,
      e.status,
    ]);

    const escapeCSV = (value: unknown) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map(row => row.map(escapeCSV).join(','))
      .join('\r\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = 'campus-expenses.csv';
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="cms-page min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="Operational Expenses"
        description="Manage institutional expenditure, vendor invoices and payments."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => setAddOpen(true)}
            className="w-full sm:w-auto"
          >
            Record New Expense
          </Button>
        }
      />

      <AddExpenseModal
        open={addOpen || Boolean(editingExpense)}
        expense={editingExpense}
        onClose={() => {
          setAddOpen(false);
          setEditingExpense(null);
        }}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {[
          { label: 'Total Expenses', value: totalSpent, color: 'text-slate-900 dark:text-white' },
          { label: 'Paid Expenses', value: paidTotal, color: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Pending Expenses', value: pendingTotal, color: 'text-amber-600 dark:text-amber-400' },
        ].map(card => (
          <div key={card.label} className="cms-panel min-w-0 p-4 sm:p-5">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className={`mt-2 truncate text-xl font-extrabold ${card.color}`}>
              ₹{card.value.toLocaleString('en-IN')}
            </p>
          </div>
        ))}

        <div className="cms-panel min-w-0 p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Highest Expense Category</p>
          <p className="mt-2 truncate text-xl font-extrabold text-blue-600 dark:text-blue-400">
            {highestCategory}
          </p>
        </div>
      </div>

      <div className="cms-panel min-w-0 space-y-4 p-3.5 sm:p-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search title, vendor or receipt number..."
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <Select
              value={categoryFilter}
              onChange={setCategoryFilter}
              className="w-full sm:w-44"
              options={categories.map(c => ({ value: c, label: c }))}
            />

            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              className="w-full sm:w-36"
              options={[
                { value: 'All', label: 'All Status' },
                { value: 'Paid', label: 'Paid' },
                { value: 'Pending', label: 'Pending' },
              ]}
            />

            <Button
              variant="secondary"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={exportCSV}
              className="w-full sm:w-auto"
            >
              Export CSV
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="whitespace-nowrap px-4 py-3">Sr. No.</th>
                <th className="whitespace-nowrap px-3 py-3">Receipt No.</th>
                <th className="whitespace-nowrap px-3 py-3">Expense</th>
                <th className="whitespace-nowrap px-3 py-3">Category</th>
                <th className="whitespace-nowrap px-3 py-3">Vendor</th>
                <th className="whitespace-nowrap px-3 py-3">Date</th>
                <th className="whitespace-nowrap px-3 py-3">Mode</th>
                <th className="whitespace-nowrap px-3 py-3">Amount</th>
                <th className="whitespace-nowrap px-3 py-3">Status</th>
                <th className="whitespace-nowrap px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((e, index) => (
                <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                    {index + 1}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-semibold text-blue-600 dark:text-blue-400">
                    {e.receiptNo}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold text-slate-800 dark:text-white">
                    {e.title}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-700 dark:text-slate-300">
                    {e.category}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-700 dark:text-slate-300">
                    {e.vendor || e.paidTo || 'Direct'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-400">
                    {e.date}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-400">
                    {e.paymentMode}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-bold text-slate-900 dark:text-white">
                    ₹{Number(e.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-1 font-bold ${
                      e.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                    }`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button
                      type="button"
                      title="Edit expense"
                      aria-label={`Edit ${e.title}`}
                      onClick={() => setEditingExpense(e)}
                      className="cursor-pointer rounded-lg p-2 text-blue-600 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        title="Delete expense"
                        aria-label={`Delete ${e.title}`}
                        onClick={() => handleDelete(e)}
                        className="cursor-pointer rounded-lg p-2 text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    No matching expense records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-1 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>Showing {filtered.length} of {expenses.length} records</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Filtered total: ₹{filtered.reduce((sum, e) => sum + Number(e.amount || 0), 0).toLocaleString('en-IN')}
          </span>
        </div>
      </div>
    </div>
  );
};

export const AddExpensePage: React.FC = () => {
  const { addExpense, setCurrentRoute, showToast } = useApp();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    category: 'Utilities',
    amount: '',
    vendor: '',
    paymentMode: 'Bank Transfer' as 'Bank Transfer' | 'Cash' | 'Cheque' | 'UPI',
    date: new Date().toISOString().split('T')[0],
    status: 'Paid' as 'Paid' | 'Pending',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.amount) {
      showToast('Validation Error', 'Title and valid amount are required.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const expensePayload = {
        title: formData.title.trim(),
        category: formData.category,
        amount: Number(formData.amount),
        vendor: formData.vendor.trim(),
        paidTo: formData.vendor.trim() || 'Direct',
        paymentMode: formData.paymentMode,
        date: formData.date || new Date().toISOString().slice(0, 10),
        status: formData.status,
        receiptNo: `RCP-${Date.now()}`,
      };

      await addExpense(expensePayload);

      showToast('Expense Recorded', `Disbursal of ₹${Number(formData.amount).toLocaleString('en-IN')} saved successfully.`, 'success');
      setCurrentRoute('expenses/expense-list');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl min-w-0 space-y-4 sm:space-y-6">
      <div className="cms-panel p-4 sm:p-6">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Record Institutional Expense</h2>
        <p className="text-xs text-slate-500">Log voucher details, invoice amount, and supplier information</p>
      </div>

      <form onSubmit={handleSubmit} className="cms-panel space-y-4 p-4 text-xs sm:p-6">
        <div>
          <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Expense Title / Description *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Physics Laboratory Glassware Purchase"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Expense Category"
            value={formData.category}
            onChange={(v) => setFormData({ ...formData, category: v })}
            className="w-full"
            options={[
              { value: 'Utilities', label: 'Utilities & Electricity' },
              { value: 'Salaries', label: 'Staff Payroll' },
              { value: 'Maintenance', label: 'Campus Maintenance' },
              { value: 'Lab & Sports', label: 'Lab & Sports Supplies' },
              { value: 'Events', label: 'School Events & Sports Day' },
              { value: 'Stationery', label: 'Printing & Exam Papers' },
            ]}
          />

          <div>
            <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Disbursed Amount (₹) *
            </label>
            <input
              type="number"
              required
              min="1"
              placeholder="e.g. 15000"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-bold text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Vendor / Payee
            </label>
            <input
              type="text"
              placeholder="e.g. Apex Scientific Supplies"
              value={formData.vendor}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-800 outline-none focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <Select
            label="Payment Mode"
            value={formData.paymentMode}
            onChange={(v) => setFormData({ ...formData, paymentMode: v as 'Bank Transfer' | 'Cash' | 'Cheque' | 'UPI' })}
            className="w-full"
            options={[
              { value: 'Bank Transfer', label: 'Bank Transfer (NEFT/RTGS)' },
              { value: 'UPI', label: 'UPI / Merchant' },
              { value: 'Cheque', label: 'Cheque Payment' },
              { value: 'Cash', label: 'Petty Cash' },
            ]}
          />
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={() => setCurrentRoute('expenses/expense-list')}
            className="w-full cursor-pointer rounded-xl border border-slate-200 px-4 py-2.5 font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 sm:w-auto"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full cursor-pointer rounded-xl bg-blue-600 px-6 py-2.5 font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            Save Expense
          </button>
        </div>
      </form>
    </div>
  );
};

export const VendorPaymentsPage: React.FC = () => {
  const { expenses } = useApp();

  const vendorMap: Record<string, { service: string; totalPaid: number; pendingDue: number }> = {};

  expenses.forEach(e => {
    const vendorName = e.vendor?.trim() || 'General Vendor';
    if (!vendorMap[vendorName]) {
      vendorMap[vendorName] = { service: e.category || 'Supplies', totalPaid: 0, pendingDue: 0 };
    }
    if (e.status === 'Pending') {
      vendorMap[vendorName].pendingDue += Number(e.amount) || 0;
    } else {
      vendorMap[vendorName].totalPaid += Number(e.amount) || 0;
    }
  });

  const vendorList = Object.entries(vendorMap).map(([name, data]) => ({
    name,
    service: data.service,
    totalPaid: data.totalPaid,
    due: data.pendingDue,
    status: data.pendingDue > 0 ? 'Payment Pending' : 'Cleared',
  }));

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <div className="cms-panel p-4 sm:p-6">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Vendor &amp; Partner Invoices</h2>
        <p className="text-xs text-slate-500">Corporate suppliers, service contracts, and payment settlement ledger</p>
      </div>

      <div className="cms-panel overflow-hidden">
        {vendorList.length === 0 ? (
          <div className="px-4 py-12 text-center text-xs text-slate-400">
            No vendor transactions logged. As new operational expenses are registered with vendor names, they will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-400 dark:border-slate-800 dark:bg-slate-800/60">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3.5">Sr. No.</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Vendor Partner</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Service Scope</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Total Paid</th>
                  <th className="whitespace-nowrap px-3 py-3.5">Outstanding Due</th>
                  <th className="whitespace-nowrap px-4 py-3.5 text-right">Settlement Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {vendorList.map((v, index) => (
                  <tr key={v.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                      {index + 1}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-800 dark:text-white">
                      {v.name}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-slate-600 dark:text-slate-400">
                      {v.service}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-semibold text-slate-700 dark:text-slate-300">
                      ₹{v.totalPaid.toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-bold text-slate-900 dark:text-white">
                      {v.due > 0 ? `₹${v.due.toLocaleString('en-IN')}` : 'Nil'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        v.status === 'Cleared'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                      }`}>
                        {v.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};