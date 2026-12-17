/**
 * Buttons. `Button` is for labelled actions; `IconButton` is for icon-only
 * controls and *requires* an accessible label.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'ghost'

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    'bg-accent text-bg font-semibold hover:brightness-110 shadow-[0_0_24px_-6px_var(--accent)]',
  ghost: 'text-text hover:bg-surface-2 border border-line',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      // Default to type="button" so buttons inside forms never submit by accident.
      type={type}
      className={`disabled:border-line disabled:bg-surface-2 disabled:text-muted inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm transition disabled:cursor-not-allowed disabled:border disabled:shadow-none disabled:brightness-100 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  )
}

type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  /** Accessible name, also shown as a tooltip. */
  label: string
  icon: ReactNode
}

export function IconButton({
  label,
  icon,
  className = '',
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`text-muted hover:text-text hover:bg-surface-2 inline-flex h-10 w-10 items-center justify-center rounded-xl transition ${className}`}
      {...props}
    >
      {icon}
    </button>
  )
}
