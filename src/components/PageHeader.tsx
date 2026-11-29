import type { ReactNode } from 'react'
export const PageHeader = ({ title, sub, actions, back }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; back?: ReactNode }) => (
  <div className="mb-6">
    {back}
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-[24px] font-semibold leading-tight tracking-tight">{title}</h2>{sub && <p className="mt-1 text-[14px] text-mute">{sub}</p>}</div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  </div>
)
