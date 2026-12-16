import { useState } from 'react';
import { errorMessage, isApiError } from '../../lib/api-client';

export function useSubmit<T>(action: (input: T) => Promise<void>) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const submit = async (input: T) => {
    setPending(true);
    setError(null);
    setFieldErrors({});
    try {
      await action(input);
    } catch (caught) {
      if (isApiError(caught) && caught.fieldErrors.length > 0) {
        setFieldErrors(Object.fromEntries(caught.fieldErrors.map(field => [field.field, field.message])));
      } else {
        setError(errorMessage(caught));
      }
      setPending(false);
    }
  };
  return { submit, pending, error, fieldErrors };
}
