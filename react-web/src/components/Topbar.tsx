import { useEffect, useRef, useState, type ReactNode } from 'react'
import { number, timeLabel } from '../lib/format'
import { REFRESH_OPTIONS } from './Sidebar'

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  width: 18,
  height: 18,
}

type ThemeId = 'light' | 'dark' | 'glass' | 'dark-glass'

const THEMES: { id: ThemeId; dark: boolean; glass: boolean; label: string; desc: string; icon: ReactNode }[] = [
  {
    id: 'light',
    dark: false,
    glass: false,
    label: 'Light',
    desc: 'Clean, light surfaces',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
      </svg>
    ),
  },
  {
    id: 'dark',
    dark: true,
    glass: false,
    label: 'Dark',
    desc: 'Low-light dark surfaces',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      </svg>
    ),
  },
  {
    id: 'glass',
    dark: false,
    glass: true,
    label: 'Glass',
    desc: 'Light with liquid glass',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.7 6.2 8.5a6.8 6.8 0 0 0 11.6 0Z" />
      </svg>
    ),
  },
  {
    id: 'dark-glass',
    dark: true,
    glass: true,
    label: 'Dark glass',
    desc: 'Dark with liquid glass',
    icon: (
      <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2.7 6.2 8.5a6.8 6.8 0 0 0 11.6 0Z" />
        <path d="M12 2.7 6.2 8.5a6.8 6.8 0 0 0 11.6 0Z" fill="currentColor" opacity={0.35} />
      </svg>
    ),
  },
]

export function Topbar({
  openSidebar,
  period,
  records,
  lastUpdated,
  loading,
  intervalMs,
  onInterval,
  onRefresh,
  activeFilters,
  dark,
  onDark,
  glass,
  onGlass,
}: {
  openSidebar: () => void
  period: string
  records: number
  lastUpdated: Date | null
  loading: boolean
  intervalMs: number
  onInterval: (ms: number) => void
  onRefresh: () => void
  activeFilters: number
  dark: boolean
  onDark: (v: boolean) => void
  glass: boolean
  onGlass: (v: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const activeId: ThemeId = dark ? (glass ? 'dark-glass' : 'dark') : glass ? 'glass' : 'light'

  return (
    <header className="topbar">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-4 px-5">
        <button
          onClick={openSidebar}
          className="btn btn-ghost px-2.5 lg:hidden"
          aria-label="Open filters"
        >
          <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[19px] font-bold tracking-tight text-ink">
            Retail overview
          </h1>
          <p className="truncate text-[12.5px] text-ink-soft">
            {period} · {number(records)} records
            {lastUpdated && (
              <>
                {' '}
                · synced {timeLabel(lastUpdated)}
              </>
            )}
            {activeFilters > 0 && (
              <>
                {' '}
                · <span className="font-semibold text-primary">{activeFilters} filter{activeFilters > 1 ? 's' : ''}</span>
              </>
            )}
          </p>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <div className="segment">
            {REFRESH_OPTIONS.map((o) => (
              <button key={o.label} aria-pressed={intervalMs === o.ms} onClick={() => onInterval(o.ms)}>
                {o.label}
              </button>
            ))}
          </div>
          <button onClick={onRefresh} disabled={loading} className="btn btn-primary">
            <svg {...stroke} width={15} height={15} viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            {loading ? 'Syncing…' : 'Sync'}
          </button>

          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setOpen((v) => !v)}
              className="btn btn-ghost px-2.5"
              aria-label="Theme"
              aria-haspopup="menu"
              aria-expanded={open}
              title="Theme"
            >
              <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 22a10 10 0 1 1 10-10c0 2-1.6 3-3 3h-2.5a2 2 0 0 0-1.6 3.3c.4.6.2 1.4-.6 1.7-.9.4-1.4 1.3-1.4 2.2V21a1 1 0 0 1-1 1Z" />
                <circle cx="7.5" cy="11.5" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="11" cy="7.5" r="1.2" fill="currentColor" stroke="none" />
                <circle cx="16" cy="8" r="1.2" fill="currentColor" stroke="none" />
              </svg>
            </button>

            {open && (
              <div
                role="menu"
                className="card absolute right-0 top-[calc(100%+8px)] z-50 w-[248px] p-1.5"
                style={{ minWidth: 248 }}
              >
                {THEMES.map((t) => {
                  const active = t.id === activeId
                  return (
                    <button
                      key={t.id}
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => {
                        onDark(t.dark)
                        onGlass(t.glass)
                        setOpen(false)
                      }}
                      className={`flex w-full items-center gap-3 rounded-[9px] px-2.5 py-2 text-left transition-colors ${
                        active ? 'bg-primary-soft' : 'hover:bg-surface-2'
                      }`}
                    >
                      <span
                        className={`icon-chip h-8 w-8 rounded-[9px] ${
                          active ? 'text-primary' : 'text-ink-soft'
                        }`}
                        style={{
                          background: active
                            ? 'color-mix(in srgb, var(--color-primary) 14%, transparent)'
                            : 'var(--color-surface-2)',
                        }}
                      >
                        {t.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-semibold text-ink">{t.label}</span>
                        <span className="block text-[11.5px] text-ink-soft">{t.desc}</span>
                      </span>
                      {active && (
                        <svg
                          width={15}
                          height={15}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="flex-none text-primary"
                          aria-hidden="true"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <button className="btn btn-ghost px-2.5" aria-label="Notifications">
            <svg {...stroke} viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </button>
          <div
            className="flex h-9 w-9 items-center justify-center rounded-full text-[12.5px] font-bold text-white"
            style={{ background: 'linear-gradient(135deg, #6366F1, #8B5CF6)' }}
            aria-hidden="true"
          >
            RL
          </div>
        </div>

        <span
          className="hidden items-center gap-1.5 rounded-full border border-rule px-2.5 py-1 text-[11px] font-semibold sm:flex"
          title="Live from Google Sheets"
        >
          <span className={`live-dot ${intervalMs === 0 ? 'off' : ''}`} />
          Live
        </span>
      </div>
    </header>
  )
}
