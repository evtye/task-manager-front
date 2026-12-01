import { useEffect, useState } from 'react';
import type { Api, Query } from '../api/http';

type Resource<T> = { data?: T; error?: unknown; loading: boolean };

export function useResource<T>(api: Api, path: string, query?: Query, revision = 0): Resource<T> {
  const parameters = JSON.stringify(query ?? {});
  const key = JSON.stringify([path, parameters, revision]);
  const [result, setResult] = useState<{ key: string; resource: Resource<T> }>();

  useEffect(() => {
    const controller = new AbortController();
    api<T>(path, { query: JSON.parse(parameters), signal: controller.signal }).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, resource: { data, loading: false } });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setResult({ key, resource: { error, loading: false } });
      },
    );
    return () => controller.abort();
  }, [api, key, path, parameters]);

  return result?.key === key ? result.resource : { loading: true };
}
