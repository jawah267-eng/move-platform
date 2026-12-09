import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { cn } from '@/lib/cn'

type ArrowLinkProps = {
  children: ReactNode
  className?: string
  to?: string
  href?: string
  external?: boolean
  tone?: 'dark' | 'light'
}

export function ArrowLink({
  children,
  className,
  to,
  href,
  external = false,
  tone = 'dark',
}: ArrowLinkProps) {
  const classes = cn(
    'group inline-flex items-center gap-2.5 text-[0.8125rem] font-medium transition-colors duration-300',
    tone === 'light' ? 'text-ivory/80 hover:text-ivory' : 'text-ink/70 hover:text-ink',
    className,
  )

  const content = (
    <>
      <span className="relative pb-0.5">
        {children}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-100 bg-current transition-transform duration-500 ease-out-expo group-hover:scale-x-0 rtl:origin-right"
        />
      </span>
      {external ? (
        <ArrowUpRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100" />
      ) : (
        <ArrowRight className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1 rtl:rotate-180" />
      )}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes}>
        {content}
      </Link>
    )
  }

  return (
    <a
      href={href}
      className={classes}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer noopener' : undefined}
    >
      {content}
    </a>
  )
}
