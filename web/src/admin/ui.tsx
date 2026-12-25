import { useCallback, useEffect, useState, type ComponentProps } from 'react';

import { api } from './api';

export function Button({
  kind = 'primary',
  className = '',
  ...props
}: ComponentProps<'button'> & { kind?: 'primary' | 'outline' | 'danger' }) {
  const look = {
    primary: 'bg-green text-white hover:bg-green-dark',
    outline: 'border border-line bg-white text-ink hover:border-green',
    danger: 'border border-danger bg-white text-danger hover:bg-danger hover:text-white',
  }[kind];
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-full px-5 py-2 font-semibold transition-colors disabled:opacity-50 ${look} ${className}`}
    />
  );
}

export function Field({ label, ...props }: ComponentProps<'input'> & { label: string }) {
  return (
    <label className="block font-semibold">
      {label}
      <input
        {...props}
        className="mt-1 block min-h-11 w-full rounded-xl border border-line bg-white px-3 py-2 font-normal"
      />
    </label>
  );
}

export function Problem({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="font-semibold text-danger">
      {message}
    </p>
  ) : null;
}

/** Load something from the API, and again when `reload` is called. */
export function useApi<T>(path: string) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>({ path });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api<T>(path).then(
      (data) => active && setResult({ path, data }),
      (error: Error) => active && setResult({ path, error: error.message }),
    );
    return () => {
      active = false;
    };
  }, [path, attempt]);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { data: result.data, error: result.path === path ? result.error : undefined, reload };
}
