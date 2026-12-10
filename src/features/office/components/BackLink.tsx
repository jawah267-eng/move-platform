import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-11 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-ink/45 transition-colors hover:text-ink rtl:tracking-[0.02em]"
    >
      <ArrowLeft
        className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1 rtl:rotate-180 rtl:group-hover:translate-x-1"
        aria-hidden="true"
      />
      {children}
    </Link>
  )
}
