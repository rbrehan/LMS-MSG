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
      'Receipt Number',
      'Title',
      'Category',
      'Vendor',
      'Date',
      'Payment Mode',
      'Amount',
      'Status',
    ];

    const rows = filtered.map(e => [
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
    <div className="cms-page space-y-6">
      <PageHeader
        title="Operational Expenses"
        description="Manage institutional expenditure, vendor invoices and payments."
        actions={
          <Button
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setAddOpen(true)}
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

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          { label: 'Total Expenses', value: totalSpent, color: 'text-slate-900 dark:text-white' },
          { label: 'Paid Expenses', value: paidTotal, color: 'text-emerald-600' },
          { label: 'Pending Expenses', value: pendingTotal, color: 'text-amber-600' },
        ].map(card => (
          <div key={card.label} className="cms-panel p-4">
            <p className="text-xs text-slate-500 font-semibold">{card.label}</p>
            <p className={`text-xl font-extrabold mt-2 ${card.color}`}>
              ₹{card.value.toLocaleString('en-IN')}
            </p>
          </div>
        ))}

        <div className="cms-panel p-4">
          <p className="text-xs text-slate-500 font-semibold">Highest Expense Category</p>
          <p className="text-xl font-extrabold text-blue-600 mt-2 truncate">
            {highestCategory}
          </p>
        </div>
      </div>

      <div className="cms-panel p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search title, vendor or receipt number..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 dark:bg-slate-800 dark:border-slate-700 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <Select
              value={categoryFilter}
              onChange={setCategoryFilter}
              options={categories.map(c => ({ value: c, label: c }))}
            />

            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: 'All', label: 'All Status' },
                { value: 'Paid', label: 'Paid' },
                { value: 'Pending', label: 'Pending' },
              ]}
            />

            <Button
              variant="secondary"
              leftIcon={<Download className="w-4 h-4" />}
              onClick={exportCSV}
            >
              Export CSV
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Receipt No.</th>
                <th className="px-3 py-3">Expense</th>
                <th className="px-3 py-3">Category</th>
                <th className="px-3 py-3">Vendor</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-3 py-3">Mode</th>
                <th className="px-3 py-3">Amount</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map(e => (
                <tr key={e.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-blue-600">
                    {e.receiptNo}
                  </td>
                  <td className="px-3 py-3 font-bold text-slate-800 dark:text-white">
                    {e.title}
                  </td>
                  <td className="px-3 py-3">{e.category}</td>
                  <td className="px-3 py-3">{e.vendor || e.paidTo || 'Direct'}</td>
                  <td className="px-3 py-3">{e.date}</td>
                  <td className="px-3 py-3">{e.paymentMode}</td>
                  <td className="px-3 py-3 font-bold">
                    ₹{Number(e.amount).toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-3">
                    <span className={`px-2.5 py-1 rounded-full font-bold ${
                      e.status === 'Paid'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      title="Edit expense"
                      onClick={() => setEditingExpense(e)}
                      className="p-2 rounded-lg text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {isAdmin && (
                      <button
                        title="Delete expense"
                        onClick={() => handleDelete(e)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No matching expense records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex justify-between text-xs text-slate-500">
          <span>Showing {filtered.length} of {expenses.length} records</span>
          <span>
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

    addExpense(expensePayload);

    showToast('Expense Recorded', `Disbursal of ₹${Number(formData.amount).toLocaleString()} saved successfully.`, 'success');
    setCurrentRoute('expenses/expense-list');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="cms-panel p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Record Institutional Expense</h2>
        <p className="text-xs text-slate-500">Log voucher details, invoice amount, and supplier information</p>
      </div>

      <form onSubmit={handleSubmit} className="cms-panel p-5 sm:p-6 space-y-4 text-xs">
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
            Expense Title / Description *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Physics Laboratory Glassware Purchase"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Disbursed Amount (₹) *
            </label>
            <input
              type="number"
              required
              min="1"
              placeholder="e.g. 15000"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-bold"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Vendor / Payee
            </label>
            <input
              type="text"
              placeholder="e.g. Apex Scientific Supplies"
              value={formData.vendor}
              onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white"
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

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setCurrentRoute('expenses/expense-list')}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-50"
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

  // Extract vendors dynamically from live expenses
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
    <div className="space-y-6">
      <div className="cms-panel p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-800 dark:text-white">Vendor & Partner Invoices</h2>
        <p className="text-xs text-slate-500">Corporate suppliers, service contracts, and payment settlement ledger</p>
      </div>

      <div className="cms-panel overflow-hidden">
        {vendorList.length === 0 ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            No vendor transactions logged. As new operational expenses are registered with vendor names, they will appear here.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Vendor Partner</th>
                <th className="py-3.5 px-3">Service Scope</th>
                <th className="py-3.5 px-3">Total Paid</th>
                <th className="py-3.5 px-3">Outstanding Due</th>
                <th className="py-3.5 px-4 text-right">Settlement Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {vendorList.map(v => (
                <tr key={v.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-white">{v.name}</td>
                  <td className="py-3.5 px-3 text-slate-600 dark:text-slate-400">{v.service}</td>
                  <td className="py-3.5 px-3 font-semibold text-slate-700 dark:text-slate-300">
                    ₹{v.totalPaid.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">
                    {v.due > 0 ? `₹${v.due.toLocaleString('en-IN')}` : 'Nil'}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      v.status === 'Cleared'
                        ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400'
                        : 'bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400'
                    }`}>
                      {v.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};