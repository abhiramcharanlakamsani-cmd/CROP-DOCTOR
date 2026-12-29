import React, { useEffect } from 'react'
import { CheckCircle2, AlertCircle, X } from 'lucide-react'

interface Props {
  toast: { type: 'success' | 'error'; message: string } | null
  onClose: () => void
}

export const Toast: React.FC<Props> = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(onClose, 4200)
    return () => clearTimeout(id)
  }, [toast, onClose])

  if (!toast) return null

  return (
    <div className="fixed top-4 right-4 left-4 sm:left-auto sm:max-w-sm z-50">
      <div
        className={`flex items-start gap-2.5 rounded-xl px-4 py-3 shadow-lg text-sm font-medium ${
          toast.type === 'success'
            ? 'bg-[#14532d] text-white'
            : 'bg-red-700 text-white'
        }`}
      >
        {toast.type === 'success' ? (
          <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-200 mt-0.5" />
        ) : (
          <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-100 mt-0.5" />
        )}
        <span className="flex-1 leading-snug">{toast.message}</span>
        <button type="button" onClick={onClose} className="opacity-75 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
