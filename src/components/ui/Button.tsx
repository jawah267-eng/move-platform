import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

export type ButtonVariant = 'primary' | 'light' | 'outline' | 'outlineLight' | 'ghost'
export type ButtonSize = 'md' | 'lg'

const base =
  'group inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-medium transition-all duration-500 ease-out-expo disabled:pointer-events-none disabled:opacity-50 active:translate-y-px'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-ivory hover:bg-sage hover:shadow-[0_18px_44px_-26px_rgba(41,53,47,0.9)]',
  light: 'bg-ivory text-forest hover:bg-sand',
  outline: 'border border-ink/20 text-ink hover:border-ink/45 hover:bg-ink/[0.035]',
  outlineLight: 'border border-ivory/30 text-ivory hover:border-ivory/60 hover:bg-ivory/10',
  ghost: 'px-0 text-ink hover:text-copper',
}

const sizes: Record<ButtonSize, string> = {
  md: 'h-11 px-5 text-[0.8125rem]',
  lg: 'h-[3.25rem] px-7 text-sm',
}

export function buttonStyles(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  className?: string,
): string {
  return cn(base, variants[variant], sizes[size], className)
}

type ButtonProps = {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
} & ButtonHTMLAttributes<HTMLButtonElement>

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </button>
  )
}

type ButtonLinkProps = {
  to: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
} & Omit<ComponentProps<typeof Link>, 'to' | 'className' | 'children'>

export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link to={to} className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </Link>
  )
}

type ButtonAnchorProps = {
  href: string
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
  children: ReactNode
} & Omit<ComponentProps<'a'>, 'href' | 'className' | 'children'>

export function ButtonAnchor({
  href,
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}: ButtonAnchorProps) {
  return (
    <a href={href} className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </a>
  )
}
