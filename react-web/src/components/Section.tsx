import type { ReactNode } from 'react'

export function Section({
  id,
  title,
  sub,
  action,
  children,
}: {
  id?: string
  title: string
  sub?: string
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-20 pt-8">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[16.5px] font-bold tracking-tight text-ink">{title}</h2>
          {sub && <p className="mt-0.5 text-[13px] text-ink-soft">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
