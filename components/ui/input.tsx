import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: React.Ref<HTMLInputElement>;
  label?: string;
  error?: string;
}

export function Input({ className = '', label, error, id, ref, ...props }: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-text-muted">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={`
          w-full px-3 py-2 rounded-lg border border-border
          bg-surface-overlay text-text
          focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary
          disabled:bg-surface disabled:cursor-not-allowed
          placeholder:text-text-subtle
          ${error ? 'border-danger focus:ring-danger focus:border-danger' : ''}
          ${className}
        `}
        {...props}
      />
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
}