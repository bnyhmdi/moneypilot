import { motion } from 'framer-motion';
import { Trash2 } from 'lucide-react';

interface DeleteConfirmModalProps {
  title?: string;
  description?: string;
  onClose: () => void;
  onConfirm: () => void;
  isPending?: boolean;
  itemDetails?: {
    label: string;
    value: string;
    isNegative?: boolean;
    isPositive?: boolean;
  }[];
}

export const DeleteConfirmModal = ({
  title = 'Hapus Item?',
  description = 'Apakah Anda yakin ingin menghapus item ini? Tindakan ini tidak dapat dibatalkan.',
  onClose,
  onConfirm,
  isPending = false,
  itemDetails = []
}: DeleteConfirmModalProps) => {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="modal-content p-6 max-w-sm"
        style={{ borderTop: '5px solid #ef4444' }}
      >
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto" style={{ border: '1px solid rgba(239, 68, 68, 0.2)' }}>
            <Trash2 size={24} />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">{title}</h3>
            <p className="text-xs text-gray-500 mt-1">{description}</p>
          </div>
          
          {itemDetails.length > 0 && (
            <div className="p-3 bg-stone-50 border border-gray-200 rounded-xl text-left text-xs space-y-1">
              {itemDetails.map((detail, idx) => (
                <div key={idx} className="flex justify-between font-bold text-gray-800">
                  <span className="text-stone-500">{detail.label}</span>
                  <span className={detail.isNegative ? 'text-red-500' : detail.isPositive ? 'text-emerald-600' : ''}>
                    {detail.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn btn-secondary flex-1">Batal</button>
            <button
              type="button"
              onClick={onConfirm}
              className="btn btn-danger flex-1"
              disabled={isPending}
            >
              {isPending ? 'Menghapus...' : 'Ya, Hapus'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
