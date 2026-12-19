
import { useEffect, useState } from 'react';
import { Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ExpenseItem } from '../../types';
import { Button, Modal, Select } from '../ui';

type Props = {
  open: boolean;
  onClose: () => void;
  expense?: ExpenseItem | null;
};

type FormData = {
  title: string;
  category: string;
  amount: string;
  vendor: string;
  paymentMode: 'Bank Transfer' | 'Cash' | 'Cheque' | 'UPI';
  date: string;
  status: 'Paid' | 'Pending';
};

const today = () => new Date().toISOString().slice(0, 10);

const emptyForm: FormData = {
  title: '',
  category: 'Utilities',
  amount: '',
  vendor: '',
  paymentMode: 'Bank Transfer',
  date: today(),
  status: 'Paid',
};

export function AddExpenseModal({ open, onClose, expense }: Props) {
  const { addExpense, updateExpense, showToast } = useApp();

  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;

    setFormData(expense ? {
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      vendor: expense.vendor || expense.paidTo || '',
      paymentMode: expense.paymentMode,
      date: expense.date,
      status: expense.status,
    } : { ...emptyForm, date: today() });
  }, [open, expense]);

  const field =
    'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const amount = Number(formData.amount);

    if (!formData.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      showToast('Validation Error', 'Enter a title and a valid positive amount.', 'warning');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        title: formData.title.trim(),
        category: formData.category,
        amount,
        vendor: formData.vendor.trim(),
        paidTo: formData.vendor.trim() || 'Direct',
        paymentMode: formData.paymentMode,
        date: formData.date,
        status: formData.status,
        receiptNo: expense?.receiptNo || `EXP-${Date.now()}`,
      };

      if (expense) {
        await updateExpense(expense.id, payload);
      } else {
        await addExpense(payload);
      }

      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={expense ? 'Edit Expense' : 'Record Expense'}
      description="Manage institutional expenditure and vendor bills"
      icon={<Wallet className="h-5 w-5" />}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="add-expense-modal-form" disabled={saving}>
            {saving ? 'Saving…' : expense ? 'Save Changes' : 'Save Expense'}
          </Button>
        </>
      }
    >
      <form id="add-expense-modal-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="cms-label">Title / description *</label>
          <input
            required
            className={field}
            placeholder="e.g. Physics laboratory equipment"
            value={formData.title}
            onChange={e => setFormData({ ...formData, title: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select
            label="Category"
            value={formData.category}
            onChange={v => setFormData({ ...formData, category: v })}
            className="w-full"
            options={[
              { value: 'Utilities', label: 'Utilities & Electricity' },
              { value: 'Salaries', label: 'Staff Payroll' },
              { value: 'Maintenance', label: 'Campus Maintenance' },
              { value: 'Lab & Sports', label: 'Lab & Sports Supplies' },
              { value: 'Events', label: 'School Events' },
              { value: 'Stationery', label: 'Printing & Stationery' },
              { value: 'Transport', label: 'Transport' },
              { value: 'Other', label: 'Other' },
            ]}
          />

          <div>
            <label className="cms-label">Amount (₹) *</label>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              className={field}
              value={formData.amount}
              onChange={e => setFormData({ ...formData, amount: e.target.value })}
            />
          </div>

          <div>
            <label className="cms-label">Vendor / payee</label>
            <input
              className={field}
              placeholder="Supplier name"
              value={formData.vendor}
              onChange={e => setFormData({ ...formData, vendor: e.target.value })}
            />
          </div>

          <Select
            label="Payment mode"
            value={formData.paymentMode}
            onChange={v => setFormData({
              ...formData,
              paymentMode: v as FormData['paymentMode'],
            })}
            className="w-full"
            options={[
              { value: 'Bank Transfer', label: 'Bank Transfer' },
              { value: 'UPI', label: 'UPI' },
              { value: 'Cheque', label: 'Cheque' },
              { value: 'Cash', label: 'Cash' },
            ]}
          />

          <div>
            <label className="cms-label">Expense date</label>
            <input
              required
              type="date"
              className={field}
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
            />
          </div>

          <Select
            label="Payment status"
            value={formData.status}
            onChange={v => setFormData({
              ...formData,
              status: v as FormData['status'],
            })}
            className="w-full"
            options={[
              { value: 'Paid', label: 'Paid' },
              { value: 'Pending', label: 'Pending' },
            ]}
          />
        </div>
      </form>
    </Modal>
  );
}
