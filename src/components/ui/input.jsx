import { forwardRef } from 'react';
import { cn } from '../../lib/utils.js';

const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-11 w-full min-w-0 rounded-none border-2 border-black bg-paper px-3 py-2',
        'font-mono text-[13px] font-bold text-ink placeholder:text-black/35',
        'shadow-[3px_3px_0_#000] transition-[box-shadow,transform,background-color] duration-75',
        'focus:bg-white focus:outline-none focus-visible:-translate-x-[1px] focus-visible:-translate-y-[1px] focus-visible:shadow-[4px_4px_0_#000]',
        'disabled:cursor-not-allowed disabled:bg-black/5 disabled:opacity-60',
        'aria-invalid:border-crimson',
        className,
      )}
      {...props}
    />
  );
});

Input.displayName = 'Input';

export { Input };
export default Input;
