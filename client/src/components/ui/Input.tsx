import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  const inputId = id ?? props.name;
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-medium uppercase tracking-wider text-zinc-600">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-zinc-950 placeholder:text-zinc-400 transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-950/10 ${
          error ? 'border-rose-500 focus:border-rose-500' : 'border-zinc-200 focus:border-zinc-950'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-rose-600">{error}</p>}
      {!error && hint && <p className="text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}
