const P: Record<string, React.ReactNode> = {
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M16 14.5h1.5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.8v.2" /></>,
  shield: <><path d="M12 3 4.5 6v5.5c0 4.6 3 7.8 7.5 9.5 4.500-1.700 7.500-4.900 7.500-9.500V6z" /><path d="m9 12 2.200 2.200L15.300 10" /></>,
  link: <><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1" /><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" /></>,
  grid: <><rect x="4" y="4" width="6.500" height="8" rx="1" /><rect x="13.500" y="4" width="6.500" height="5" rx="1" /><rect x="4" y="15" width="6.500" height="5" rx="1" /><rect x="13.500" y="12" width="6.500" height="8" rx="1" /></>,
  text: <path d="M5 6h14M5 12h14M5 18h8" />,
  people: <><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.200.8 3.500 2.800 3.500 5.500" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  home: <><path d="M4 11 12 4l8 7v9H4z" /><path d="M10 20v-5h4v5" /></>,
  bus: <><rect x="4" y="4" width="16" height="13" rx="2.500" /><path d="M4 11h16M8 17v2.500M16 17v2.500" /></>,
  meal: <path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.500S15.500 3 17 3z" />,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3.800 6 3.800 9s-.8 6-3.800 9c-3-3-3.800-6-3.800-9s.8-6 3.800-9z" /></>,
  flag: <path d="M5 21V4M5 4h12l-2.500 4L17 12H5" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  gift: <><rect x="4" y="10" width="16" height="10" rx="1.500" /><path d="M3 7h18v3H3zM12 7v13M12 7C9 7 7 6 7 4.500S10 3 12 7c2-4 5-4 5-2.500S15 7 12 7" /></>,
  send: <path d="M4 12 20 4l-5 16-3.500-6.500z" />,
  out: <path d="M8 6h10v10M18 6 6 18" />,
}
export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {P[name]}
    </svg>
  )
}
