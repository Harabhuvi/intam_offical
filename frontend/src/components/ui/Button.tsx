import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/utils';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'whatsapp';
  size?: 'sm' | 'md' | 'lg';
  asChild?: boolean;
  loading?: boolean;
}

const variants = {
  primary:
    'bg-brand-600 text-white border-2 border-brand-600 hover:bg-brand-700 hover:border-brand-700 hover:-translate-y-[1px] shadow-sm-soft focus:ring-brand-500',
  secondary:
    'bg-surface-sky text-navy-dark border-2 border-[#cfe0f8] hover:bg-brand-100 hover:border-brand-300 focus:ring-brand-400',
  outline:
    'bg-transparent text-brand-600 border-2 border-brand-600 hover:bg-brand-50 focus:ring-brand-500',
  ghost:
    'bg-transparent text-navy-dark border-2 border-transparent hover:bg-gray-100 focus:ring-gray-300',
  danger:
    'bg-red-600 text-white border-2 border-red-600 hover:bg-red-700 hover:border-red-700 focus:ring-red-500',
  whatsapp:
    'bg-whatsapp text-white border-2 border-whatsapp hover:bg-whatsapp-hover hover:border-whatsapp-hover hover:-translate-y-[1px] focus:ring-green-500',
};

const sizes = {
  sm: 'px-3.5 py-1.5 text-xs',
  md: 'px-5 py-2.5 text-[0.88rem] md:text-[0.9rem]',
  lg: 'px-6 py-3.5 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', asChild, loading, children, disabled, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-DEFAULT font-bold whitespace-nowrap text-center',
          'transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2',
          'disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading && (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            )}
            {children}
          </>
        )}
      </Comp>
    );
  },
);

Button.displayName = 'Button';
