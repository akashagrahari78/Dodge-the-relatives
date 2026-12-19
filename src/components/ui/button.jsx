import { forwardRef } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils.js';

const buttonVariants = cva(
  [
    'inline-flex select-none items-center justify-center gap-2 rounded-none border-2 border-black',
    'font-extrabold uppercase leading-none tracking-wide',
    'transition-transform duration-75',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black',
    'disabled:pointer-events-none disabled:opacity-50',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-lime text-ink shadow-[4px_4px_0_#000] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        secondary:
          'bg-paper text-ink shadow-[4px_4px_0_#000] hover:-translate-x-[1px] hover:-translate-y-[1px] hover:shadow-[5px_5px_0_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none',
        crimson:
          'bg-crimson text-ink shadow-[4px_4px_0_#000] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        dark:
          'bg-ink text-paper shadow-[4px_4px_0_#D4FF00] hover:-translate-x-[2px] hover:-translate-y-[2px] hover:shadow-[6px_6px_0_#D4FF00] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
        ghost:
          'border-transparent bg-transparent text-ink shadow-none hover:bg-black/5 active:translate-y-0',
      },
      size: {
        sm: 'h-9 px-3 text-[10px]',
        md: 'min-h-10 px-3.5 py-2 text-[11px]',
        lg: 'min-h-[50px] px-4 py-3 text-[14px]',
        xl: 'min-h-[54px] px-4 py-3 text-[16px]',
        icon: 'h-10 w-10 shrink-0 p-0',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
);

const Button = forwardRef(function Button(
  { className, variant, size, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

Button.displayName = 'Button';

export { Button, buttonVariants };
export default Button;
