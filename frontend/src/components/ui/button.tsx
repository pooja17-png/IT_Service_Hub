import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '@/lib/utils';

/**
 * Button — the primary action primitive. Implements every variant and state
 * from Blueprint §20.7 (primary/secondary/tertiary/ghost/destructive; default/
 * hover/active/focus/disabled/loading). Variants are the ONLY way to style a
 * button, so buttons stay visually consistent everywhere.
 */
const buttonVariants = cva(
  // Base: layout, typography, focus ring, transition, disabled handling.
  // Transition spans color/shadow/transform so hover elevation animates smoothly.
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold ' +
    'transition-[color,background-color,border-color,box-shadow,transform] duration-200 ' +
    'ease-[var(--ease-standard)] outline-none ' +
    'focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ' +
    'focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 ' +
    'select-none [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        // Primary — rich corporate blue with a colored-glow lift on hover.
        primary:
          'bg-primary text-primary-foreground shadow-brand hover:bg-primary-emphasis ' +
          'hover:-translate-y-px hover:shadow-lg active:translate-y-0 active:scale-[0.985]',
        // Secondary — white surface, subtle blue outline that deepens on hover.
        secondary:
          'bg-surface text-brand-700 border border-brand-200 shadow-xs ' +
          'hover:border-brand-300 hover:bg-brand-50 active:scale-[0.985] ' +
          'dark:text-brand-200 dark:border-brand-800 dark:hover:border-brand-700 dark:hover:bg-brand-950/40',
        tertiary: 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-200',
        ghost: 'text-foreground hover:bg-surface-muted active:scale-[0.985]',
        destructive:
          'bg-danger text-danger-foreground shadow-sm hover:brightness-95 active:scale-[0.985]',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-8 px-3.5 text-sm [&_svg]:size-4',
        md: 'h-10 px-4.5 text-sm [&_svg]:size-4',
        lg: 'h-12 px-7 text-base [&_svg]:size-5',
        icon: 'size-10 [&_svg]:size-5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Render as the child element (e.g. an <a> or router Link) via Radix Slot. */
  asChild?: boolean;
  /** Shows a spinner and disables the button. */
  isLoading?: boolean;
  /** Icon rendered before the label. */
  leftIcon?: ReactNode;
  /** Icon rendered after the label. */
  rightIcon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, asChild = false, isLoading = false, leftIcon, rightIcon, children, disabled, ...props },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';
    const isDisabled = disabled ?? isLoading;

    // asChild expects a single child; render it untouched (no spinner injection).
    if (asChild) {
      return (
        <Comp className={cn(buttonVariants({ variant, size }), className)} ref={ref} {...props}>
          {children}
        </Comp>
      );
    }

    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), className)}
        ref={ref}
        disabled={isDisabled}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading ? <Loader2 className="animate-spin" aria-hidden /> : leftIcon}
        {children}
        {!isLoading && rightIcon}
      </Comp>
    );
  },
);
Button.displayName = 'Button';

export { buttonVariants };
