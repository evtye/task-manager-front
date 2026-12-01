import { useCallback, useEffect, useState } from 'react';
import { usersApi } from '../api/clients';
import type { Page, User } from '../api/types';
import { chooseActor } from './selection';

const sessionKey = 'task-manager-actor';

export function userName(id: number | null, users: User[]) {
  if (id === null) return 'Не назначен';
  const user = users.find((entry) => entry.id === id);
  return user ? `${user.first_name} ${user.last_name}` : `Пользователь #${id}`;
}

export function useSession() {
  const [users, setUsers] = useState<User[]>([]);
  const [selected, select] = useState<number | null>(() => Number(localStorage.getItem(sessionKey)) || null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError(null);
      const directory: User[] = [];
      try {
        let offset = 0;
        while (true) {
          const page: Page<User> = await usersApi('/users', {
            query: { sort: 'id', order: 'asc', limit: 100, offset },
            signal: controller.signal,
          });
          directory.push(...page.items);
          offset += page.items.length;
          if (!page.items.length || offset >= page.total) break;
        }
        if (controller.signal.aborted) return;
        setUsers(directory);
        select((current) => chooseActor(directory, current));
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void load();
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (selected === null) localStorage.removeItem(sessionKey);
    else localStorage.setItem(sessionKey, String(selected));
  }, [selected]);

  const active = users.filter((user) => user.is_active);
  const actor = active.find((user) => user.id === selected);
  return { users, active, actor, select, refresh, loading, error };
}

export type Session = ReturnType<typeof useSession>;
