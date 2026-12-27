'use client'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { adminHref, SIDE_KEYS, SIDES, sideOf, type Side } from '@/lib/sides'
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

/** Moves between the two programs, staying on the same page where the other one has it. */
function SideSwitch({ side, admin, path }: { side: Side; admin: boolean; path: string }) {
  const href = (to: Side) => {
    if (admin) return adminHref(/^\/admin\/programs\/(\d+|new)$/.test(path) ? '/admin' : path, to)
    const here = path.slice(SIDES[side].base.length)
    return SIDES[to].base + (here.startsWith('/country/') ? '/projects' : here) || '/'
  }
  return (
    <nav className="seg sides" aria-label="Program">
      {SIDE_KEYS.map((k) => <Link key={k} href={k === side ? '#main' : href(k)} aria-current={k === side ? 'true' : undefined} aria-label={`${SIDES[k].short}, ${SIDES[k].name}`}><b>{SIDES[k].short}</b><small>{SIDES[k].kind}</small></Link>)}
    </nav>
  )
}

/** `side` is set on the public pages. In the admin it comes from the address. */
export function Shell({ side: fixed, title, sub, nav, foot, children }: { side?: Side; title: string; sub: string; nav: NavGroup[]; foot: React.ReactNode; children: React.ReactNode }) {
  const path = usePathname(), admin = !fixed
  const side = fixed ?? sideOf(useSearchParams().get('p')), home = SIDES[side].base || '/'
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const isOn = (href: string) => (href === home ? path === home : href === '/admin' ? path === '/admin' || path.startsWith('/admin/programs') : path.startsWith(href))
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <aside className="side" data-open={open}>
        <div className="brand">
          <Link href={home}><b>{title}</b><span>{sub}</span></Link>
          <button type="button" className="burger" aria-expanded={open} aria-controls="nav" aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} size={24} />
          </button>
        </div>
        <SideSwitch side={side} admin={admin} path={path} />
        <div className="side-body" id="nav">
          <nav aria-label="Main">
            {nav.map((g, i) => (
              <div key={i}>
                {g.label && <p className="nav-label">{g.label}</p>}
                {g.items.map((n) => (
                  <div key={n.href}>
                    <Link href={admin ? adminHref(n.href, side) : n.href} className="nav-item" aria-current={isOn(n.href) ? 'page' : undefined}><Icon name={n.icon} />{n.label}</Link>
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

export function PublicLink() {
  return <Link href={SIDES[sideOf(useSearchParams().get('p'))].base || '/'}>View public site</Link>
}
