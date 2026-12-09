import { ButtonHTMLAttributes, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loadingText?: string;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}


const baseStyles = 'inline-flex min-h-11 items-center justify-center gap-2 font-semibold transition-colors rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none';

export const buttonVariants = {
  primary: 'bg-primary-700 text-white hover:bg-primary-800 focus:ring-primary-500 dark:bg-primary-400 dark:text-background dark:hover:bg-primary-300',
  secondary: 'bg-surface text-foreground border border-control-boundary hover:bg-surface-muted focus:ring-primary-500',
  accent: 'bg-accent-400 text-primary-900 hover:bg-accent-500 focus:ring-primary-500 dark:bg-accent-500 dark:text-background dark:hover:bg-accent-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 shadow-sm hover:-translate-y-[1px]',
  ghost: 'bg-transparent text-foreground-secondary hover:text-foreground hover:bg-surface-muted',
};

export const buttonSizes = {
  sm: 'text-sm px-3 py-1.5 rounded-lg',
  md: 'text-[15px] px-6 py-2.5',
  lg: 'text-base px-8 py-3',
};

export function getButtonClasses(variant: keyof typeof buttonVariants = 'primary', size: keyof typeof buttonSizes = 'md', fullWidth: boolean = false, className: string = '') {
  return [
    baseStyles,
    buttonVariants[variant],
    buttonSizes[size],
    fullWidth ? 'w-full' : '',
    className,
  ].filter(Boolean).join(' ');
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = '',
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loadingText,
      icon,
      fullWidth = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const classes = getButtonClasses(variant, size, fullWidth, className);

    return (
      <button
        ref={ref}
        className={classes}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            {loadingText ? loadingText : children}
          </>
        ) : (
          <>
            {icon && icon}
            {children}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
