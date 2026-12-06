import { forwardRef, type ReactNode, type ButtonHTMLAttributes } from 'react'
import { Loader2 } from 'lucide-react'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'secondary' | 'success'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  icon?: ReactNode
  iconPosition?: 'left' | 'right'
  fullWidth?: boolean
}

const variantStyles: Record<string, string> = {
  primary: 'bg-cyan-600 text-white hover:bg-cyan-500 active:bg-cyan-700 shadow-[0_0_15px_rgba(34,211,238,0.25)] focus:ring-cyan-500',
  outline: 'bg-transparent text-cyan-300 border border-cyan-500/50 hover:bg-cyan-600/20 active:bg-cyan-600/30 focus:ring-cyan-500',
  ghost: 'bg-transparent text-slate-300 hover:bg-white/5 hover:text-white active:bg-white/10 focus:ring-slate-500',
  danger: 'bg-red-600 text-white hover:bg-red-500 active:bg-red-700 shadow-[0_0_15px_rgba(239,68,68,0.2)] focus:ring-red-500',
  secondary: 'bg-slate-700 text-white hover:bg-slate-600 active:bg-slate-800 focus:ring-slate-500',
  success: 'bg-emerald-600 text-white hover:bg-emerald-500 active:bg-emerald-700 shadow-[0_0_15px_rgba(16,185,129,0.25)] focus:ring-emerald-500',
}

const sizeStyles: Record<string, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      icon,
      iconPosition = 'left',
      fullWidth = false,
      disabled,
      className = '',
      children,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading

    return (
      <button
        ref={ref}
        disabled={isDisabled}
        className={`
          inline-flex items-center justify-center font-semibold rounded-lg
          transition-all duration-200 ease-out
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:transform-none
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-navy
          ${variantStyles[variant] || variantStyles.primary}
          ${sizeStyles[size] || sizeStyles.md}
          ${fullWidth ? 'w-full' : ''}
          ${!isDisabled && variant !== 'ghost' ? 'hover:-translate-y-0.5 hover:shadow-lg' : ''}
          ${className}
        `}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            <span className="sr-only">Loading...</span>
          </>
        ) : icon && iconPosition === 'left' ? (
          <span aria-hidden="true">{icon}</span>
        ) : null}
        {children}
        {!loading && icon && iconPosition === 'right' ? (
          <span aria-hidden="true">{icon}</span>
        ) : null}
      </button>
    )
  }
)

Button.displayName = 'Button'

// Convenience exports
export const PrimaryButton = (props: Omit<ButtonProps, 'variant'>) => <Button variant="primary" {...props} />
export const OutlineButton = (props: Omit<ButtonProps, 'variant'>) => <Button variant="outline" {...props} />
export const GhostButton = (props: Omit<ButtonProps, 'variant'>) => <Button variant="ghost" {...props} />
export const DangerButton = (props: Omit<ButtonProps, 'variant'>) => <Button variant="danger" {...props} />
export const SecondaryButton = (props: Omit<ButtonProps, 'variant'>) => <Button variant="secondary" {...props} />
export const SuccessButton = (props: Omit<ButtonProps, 'variant'>) => <Button variant="success" {...props} />