import { useEffect, useState } from 'react';
import { roles } from './api/types';
import { useSession, userName } from './session/useSession';
import { ErrorNotice } from './ui/Feedback';
import { Tasks } from './tasks/Tasks';
import { Users } from './users/Users';

export default function App() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1));
  const session = useSession();

  useEffect(() => {
    const onHashChange = () => setRoute(window.location.hash.slice(1));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const onUsers = route === '/users';
  return (
    <>
      <header className="shell-header">
        <div className="header-inner">
          <a className="brand" href="#/tasks"><span aria-hidden="true">TM</span>Task Manager</a>
          <nav aria-label="Разделы">
            <a href="#/tasks" aria-current={!onUsers ? 'page' : undefined}>Задачи</a>
            <a href="#/users" aria-current={onUsers ? 'page' : undefined}>Пользователи</a>
          </nav>
          <label className="actor">
            Текущий пользователь
            <select value={session.actor?.id ?? ''} onChange={(event) => session.select(Number(event.target.value))}>
              {!session.actor && <option value="">{session.loading ? 'Загрузка…' : 'Нет активных пользователей'}</option>}
              {session.active.map((user) => (
                <option key={user.id} value={user.id}>{userName(user.id, session.users)} · {roles[user.role]}</option>
              ))}
            </select>
          </label>
        </div>
      </header>
      <main>
        {session.error != null && <ErrorNotice error={session.error} retry={session.refresh} />}
        {onUsers ? <Users session={session} /> : <Tasks session={session} route={route} />}
      </main>
    </>
  );
}
