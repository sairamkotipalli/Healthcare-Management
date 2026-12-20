import type { InputHTMLAttributes, ReactNode } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: ReactNode;
  required?: boolean;
  /** Shown below the field in red. */
  error?: string | false | null;
  /** Replaces the input, for a select or text area with the same id. */
  children?: ReactNode;
}

/** Label, field and message, tied together for screen readers. */
export function Field({ id, label, required, error, children, ...input }: Props) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label} {required && <span className="required" aria-hidden="true">*</span>}</label>
      {children ?? <input id={id} className="form-control" aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} {...input} />}
      {error && <span className="invalid-feedback" id={`${id}-error`}>{error}</span>}
    </div>
  );
}
