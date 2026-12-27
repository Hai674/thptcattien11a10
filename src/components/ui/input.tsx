import * as React from 'react';
import { cn } from '@/utils/cn';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-11 w-full rounded-2xl border border-stone-200 dark:border-white/10 bg-white/90 dark:bg-black/40 backdrop-blur-md px-4 py-2 text-base sm:text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 shadow-sm transition-all duration-200 hover:border-stone-300 dark:hover:border-white/20 focus-visible:outline-none focus-visible:border-red-600/60 dark:focus-visible:border-amber-400/60 focus-visible:ring-2 focus-visible:ring-red-500/20 dark:focus-visible:ring-amber-500/20 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
