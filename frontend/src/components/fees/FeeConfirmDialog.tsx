import React from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button, Modal } from "@/src/components/ui";

type FeeConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export const FeeConfirmDialog: React.FC<FeeConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmText = "Confirm",
  loading = false,
  onCancel,
  onConfirm,
}) => {
  return (
    <Modal
      open={open}
      onClose={() => !loading && onCancel()}
      title={title}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="rounded-lg bg-amber-100 p-2 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
            <AlertTriangle size={20} />
          </div>

          <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">
            {message}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            onClick={onCancel}
            disabled={loading}
          >
            <X size={15} className="mr-1" />
            Cancel
          </Button>

          <Button
            type="button"
            onClick={onConfirm}
            loading={loading}
            className="bg-rose-600 hover:bg-rose-700"
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Modal>
  );
};