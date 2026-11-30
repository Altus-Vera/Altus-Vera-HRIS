import { Modal } from './Modal'
import { AlertTriangle } from 'lucide-react'

interface Props {
  open: boolean
  title?: string
  message: string
  onConfirm: () => void
  onCancel: () => void
  isLoading?: boolean
}

export function ConfirmDialog({ open, title = 'Confirm Delete', message, onConfirm, onCancel, isLoading }: Props) {
  return (
    <Modal title={title} open={open} onClose={onCancel} size="sm">
      <div className="flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 bg-danger-soft rounded-2xl flex items-center justify-center">
          <AlertTriangle size={24} className="text-danger" />
        </div>
        <p className="text-body text-sm">{message}</p>
        <div className="flex gap-3 w-full">
          <button
            onClick={onCancel}
            className="btn btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className="btn btn-danger flex-1"
          >
            {isLoading ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
