import { useState } from 'react';
import Icon from './Icon';
import { Modal } from './ui';

/** Confirmation window for permanent deletes. `children` explains what will be removed. */
export default function ConfirmDelete({
  open,
  onClose,
  title,
  children,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  onConfirm: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      size="sm"
      title={title}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={busy} data-autofocus>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger btn-danger-solid"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onConfirm();
              setBusy(false);
            }}
          >
            <Icon name="trash" /> {busy ? 'Deleting…' : 'Delete permanently'}
          </button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
