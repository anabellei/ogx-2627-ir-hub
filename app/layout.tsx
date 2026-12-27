import type { Metadata } from 'next'
import { Lato } from 'next/font/google'
import './globals.css'

const lato = Lato({ subsets: ['latin', 'latin-ext'], weight: ['400', '700', '900'], variable: '--lato' })

export const metadata: Metadata = {
  title: { default: 'Global Volunteer | AIESEC in BINUS', template: '%s | Global Volunteer, AIESEC in BINUS' },
  description: 'Find a volunteering project abroad with AIESEC in BINUS: open projects, fees, deadlines and what to expect.',
}

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lato.variable} data-theme="auto" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'auto'}catch(e){}` }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
