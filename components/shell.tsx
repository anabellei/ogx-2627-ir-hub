'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Icon } from './icons'

export type NavGroup = { label?: string; items: NavItem[] }
type NavItem = { href: string; label: string; icon: string; subs?: { href: string; label: string; count: number }[] }

function ThemeToggle() {
  const [theme, setTheme] = useState('auto')
  useEffect(() => setTheme(localStorage.getItem('theme') ?? 'auto'), [])
  const pick = (t: string) => {
    setTheme(t)
    localStorage.setItem('theme', t)
    document.documentElement.dataset.theme = t
  }
  return (
    <div className="seg" role="group" aria-label="Color theme">
      {['light', 'dark', 'auto'].map((t) => (
        <button key={t} type="button" aria-pressed={theme === t} onClick={() => pick(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
      ))}
    </div>
  )
}

function Subtabs({ subs, path }: { subs: NonNullable<NavItem['subs']>; path: string }) {
  const main = subs.filter((s) => s.count > 0)
  const rest = subs.filter((s) => s.count === 0)
  const [more, setMore] = useState(false)
  const showRest = more || main.length === 0 || rest.some((s) => s.href === path)
  const tab = (s: (typeof subs)[number]) => (
    <li key={s.href}><Link href={s.href} aria-current={path === s.href ? 'page' : undefined}>{s.label}{s.count > 0 && <span className="count" title={`${s.count} open`}>{s.count}</span>}</Link></li>
  )
  return (
    <>
      <ul className="subtabs">{main.map(tab)}{showRest && rest.map(tab)}</ul>
      {rest.length > 0 && main.length > 0 && !rest.some((s) => s.href === path) && (
        <button type="button" className="more" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Show fewer' : `${rest.length} more countries`}</button>
      )}
    </>
  )
}

export function Shell({ title, sub, nav, foot, children }: { title: string; sub: string; nav: NavGroup[]; foot: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const isOn = (href: string) => (href === '/' ? path === '/' : href === '/admin' ? path === '/admin' || path.startsWith('/admin/programs') : path.startsWith(href))
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <aside className="side" data-open={open}>
        <div className="brand">
          <Link href="/"><b>{title}</b><span>{sub}</span></Link>
          <button type="button" className="burger" aria-expanded={open} aria-controls="nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} size={24} />
          </button>
        </div>
        <div className="side-body" id="nav">
          <nav aria-label="Main">
            {nav.map((g, i) => (
              <div key={i}>
                {g.label && <p className="nav-label">{g.label}</p>}
                {g.items.map((n) => (
                  <div key={n.href}>
                    <Link href={n.href} className="nav-item" aria-current={isOn(n.href) ? 'page' : undefined}><Icon name={n.icon} />{n.label}</Link>
                    {n.subs && <Subtabs subs={n.subs} path={path} />}
                  </div>
                ))}
              </div>
            ))}
          </nav>
          <div className="side-foot">{foot}<ThemeToggle /></div>
        </div>
      </aside>
      <main id="main" className="main">{children}</main>
    </div>
  )
}
