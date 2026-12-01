import { useState } from 'react';
import { usersApi } from '../api/clients';
import { roles, type Page, type User, type UserInput } from '../api/types';
import { type Session, userName } from '../session/useSession';
import { Filters, Pagination, useListing } from '../ui/Collection';
import { ErrorNotice, Loading, Success } from '../ui/Feedback';
import { useAction } from '../ui/useAction';
import { useResource } from '../ui/useResource';
import { canManageUsers, userInput } from './model';

const userFilters = [
  { name: 'q', label: 'Поиск', type: 'search', placeholder: 'Имя, фамилия или email' },
  { name: 'role', label: 'Роль', options: roles },
  { name: 'is_active', label: 'Активность', options: { true: 'Активные', false: 'Неактивные' } },
  { name: 'sort', label: 'Сортировка', options: {
    first_name: 'Имя', last_name: 'Фамилия', email: 'Email', created_at: 'Дата создания',
  }, placeholder: 'ID' },
  { name: 'order', label: 'Порядок', options: { desc: 'По убыванию' }, placeholder: 'По возрастанию' },
] as const;

function UserForm({ user, busy, save, close }: {
  user: User | null;
  busy: boolean;
  save: (draft: UserInput) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState<UserInput>(user ?? {
    first_name: '', last_name: '', email: '', role: 'employee', is_active: true,
  });
  function update<K extends keyof UserInput>(field: K, value: UserInput[K]) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  return (
    <form className="card editor" onSubmit={(event) => { event.preventDefault(); save(draft); }}>
      <h2>{user ? 'Редактировать пользователя' : 'Новый пользователь'}</h2>
      <fieldset disabled={busy} className="form-grid">
        <label>Имя<input value={draft.first_name} onChange={(event) => update('first_name', event.target.value)} required /></label>
        <label>Фамилия<input value={draft.last_name} onChange={(event) => update('last_name', event.target.value)} required /></label>
        <label>Email<input value={draft.email} onChange={(event) => update('email', event.target.value)} inputMode="email" required /></label>
        <label>Роль
          <select value={draft.role} onChange={(event) => update('role', event.target.value as UserInput['role'])}>
            {Object.entries(roles).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={draft.is_active}
          onChange={(event) => update('is_active', event.target.checked)} />Активен</label>
      </fieldset>
      <div className="actions">
        <button className="primary" disabled={busy}>Сохранить</button>
        <button type="button" onClick={close} disabled={busy}>Отмена</button>
      </div>
    </form>
  );
}

export function Users({ session }: { session: Session }) {
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState<User | null>();
  const collection = useListing();
  const { data: page, error, loading } = useResource<Page<User>>(usersApi, '/users', collection.query, revision);
  const action = useAction(session.refresh);
  const canManage = canManageUsers(session.actor);
  const actor = session.actor?.id;
  const reload = () => setRevision((value) => value + 1);

  function open(user?: User | null) {
    action.clear();
    setEditor(user);
  }

  function write(work: (actorId: number) => Promise<unknown>, message: string) {
    if (!canManage || !actor) return;
    void action.run(async () => {
      await work(actor);
      setEditor(undefined);
      reload();
      session.refresh();
    }, message);
  }

  function save(draft: UserInput) {
    if (editor === undefined) return;
    write(async (actorId) => {
      if (editor) {
        const body = userInput(draft, editor);
        if (!Object.keys(body).length) throw new Error('Измените хотя бы одно поле.');
        await usersApi(`/users/${editor.id}`, { method: 'PATCH', actor: actorId, body });
      } else {
        await usersApi('/users', { method: 'POST', actor: actorId, body: userInput(draft) });
      }
    }, editor ? 'Пользователь изменён' : 'Пользователь создан');
  }

  return (
    <>
      <div className="page-heading">
        <h1>Пользователи</h1>
        {canManage && <button className="primary" onClick={() => open(null)} disabled={action.busy}>Создать пользователя</button>}
      </div>
      {action.success && <Success>{action.success}</Success>}
      {action.error != null && <ErrorNotice error={action.error} />}
      {canManage && editor !== undefined && (
        <UserForm key={`${actor}-${editor?.id ?? 'new'}`} user={editor} busy={action.busy} save={save} close={() => open()} />
      )}
      <section className="card">
        <Filters fields={[...userFilters]} values={collection.listing.filters} apply={collection.filter} />
        {loading && <Loading />}
        {error != null && <ErrorNotice error={error} retry={reload} />}
        {page && (
          <>
            {page.items.length === 0 ? <p className="empty">Пользователи не найдены</p> : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>ID</th><th>Имя и фамилия</th><th>Email</th><th>Роль</th><th>Активность</th>{canManage && <th>Действия</th>}</tr></thead>
                  <tbody>
                    {page.items.map((user) => (
                      <tr key={user.id}>
                        <td className="id">#{user.id}</td>
                        <th scope="row">{userName(user.id, [user])}</th>
                        <td>{user.email}</td>
                        <td>{roles[user.role]}</td>
                        <td><span className={`badge ${user.is_active ? 'badge-green' : ''}`}>{user.is_active ? 'Активен' : 'Неактивен'}</span></td>
                        {canManage && (
                          <td><div className="actions">
                            <button disabled={action.busy} onClick={() => open(user)}>Изменить</button>
                            <button disabled={action.busy} onClick={() => write(
                              (actorId) => usersApi(`/users/${user.id}`, { method: 'PATCH', actor: actorId, body: { is_active: !user.is_active } }),
                              user.is_active ? 'Пользователь деактивирован' : 'Пользователь активирован',
                            )}>{user.is_active ? 'Деактивировать' : 'Активировать'}</button>
                            <button className="danger" disabled={action.busy} onClick={() => {
                              if (window.confirm(`Удалить пользователя «${userName(user.id, [user])}»?`)) {
                                write((actorId) => usersApi(`/users/${user.id}`, { method: 'DELETE', actor: actorId }), 'Пользователь удалён');
                              }
                            }}>Удалить</button>
                          </div></td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination page={page} change={collection.paginate} />
          </>
        )}
      </section>
    </>
  );
}
