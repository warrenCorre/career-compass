import { useRef, useState } from 'react';

import { ApiError } from '@/lib/api';
import { checkEmail, type Errors } from '@/lib/validate';

type Input = { focus: () => void };

/** What a form has typed in it, what is wrong with that, and whether it is being sent. */
export function useForm<T extends Record<string, string>>(start: T) {
  type Name = keyof T & string;
  const [values, setValues] = useState(start);
  const [errors, setErrors] = useState<Errors<T>>({});
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  // Known at once, where `busy` waits for the next draw and lets a quick second tap through.
  const sending = useRef(false);
  const inputs = useRef(new Map<string, Input>());

  /** Shows errors at their fields and goes to the first one. `message` is for when no field has one. */
  function show(found: Errors<T>, message = '') {
    const first = Object.keys(values).find((name) => found[name]);
    setErrors(found);
    setProblem(first ? '' : message);
    if (first) inputs.current.get(first)?.focus();
  }

  function check(found: Errors<T>) {
    show(found);
    return !Object.values(found).some(Boolean);
  }

  /** Send the form. `place` says which field a refusal from the server belongs to. */
  async function send(work: () => Promise<unknown>, place?: (error: ApiError) => Name | undefined) {
    if (sending.current) return;
    sending.current = true;
    setProblem('');
    setBusy(true);
    try {
      await work();
    } catch (error) {
      const { message } = error as Error;
      const found: Record<string, string> = error instanceof ApiError ? { ...error.fields } : {};
      // The API is stricter about emails, but explains it in technical words.
      if (found.email) found.email = checkEmail('')!;
      const name = error instanceof ApiError && place?.(error);
      if (name) found[name] = message;
      show(found as Errors<T>, message);
    }
    sending.current = false;
    setBusy(false);
  }

  /** The props for a field. `next` is the field after it, or what the last one does. */
  const bind = (name: Name, next: Name | (() => void)) => ({
    ref: (input: Input | null) => {
      if (input) inputs.current.set(name, input);
      else inputs.current.delete(name);
    },
    value: values[name],
    error: errors[name],
    onChangeText: (value: string) => {
      setValues((old) => ({ ...old, [name]: value }));
      setErrors((old) => ({ ...old, [name]: undefined }));
      setProblem('');
    },
    ...(typeof next === 'string'
      ? {
          returnKeyType: 'next' as const,
          submitBehavior: 'submit' as const,
          onSubmitEditing: () => inputs.current.get(next)?.focus(),
        }
      : { returnKeyType: 'go' as const, onSubmitEditing: next }),
  });

  return { values, errors, problem, busy, check, send, bind };
}
