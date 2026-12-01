import { useRef, useState } from 'react';
import { requestError } from '../api/http';

export function useAction(onForbidden: () => void) {
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [success, setSuccess] = useState('');

  function clear() {
    setError(null);
    setSuccess('');
  }

  async function run(action: () => Promise<void>, message: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    clear();
    try {
      await action();
      setSuccess(message);
    } catch (failure) {
      setError(failure);
      if (requestError(failure).status === 403) onForbidden();
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return { busy, error, success, clear, run };
}
