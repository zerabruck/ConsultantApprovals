import { HTMLAttributes, forwardRef } from 'react'
import { ApprovalStatus } from '@/lib/types'

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status: ApprovalStatus
}

export const StatusBadge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ status, className = '', ...props }, ref) => {
    const styles = {
      pending: 'bg-amber-100 text-amber-700',
      approved: 'bg-emerald-100 text-emerald-700',
      changes_requested: 'bg-rose-100 text-rose-700',
    }

    const labels = {
      pending: 'Pending',
      approved: 'Approved',
      changes_requested: 'Changes Requested',
    }

    return (
      <span
        ref={ref}
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${styles[status]} ${className}`}
        {...props}
      >
        {labels[status]}
      </span>
    )
  }
)

StatusBadge.displayName = 'StatusBadge'
