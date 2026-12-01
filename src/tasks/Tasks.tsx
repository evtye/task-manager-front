import { useState } from 'react';
import { tasksApi } from '../api/clients';
import { priorities, severities, statuses, taskTypes, type Page, type Task } from '../api/types';
import { type Session, userName } from '../session/useSession';
import { Filters, Pagination, useListing } from '../ui/Collection';
import { ErrorNotice, Loading, Success } from '../ui/Feedback';
import { useAction } from '../ui/useAction';
import { useResource } from '../ui/useResource';
import { createTaskInput, type TaskDraft } from './editor';
import { TaskForm } from './TaskForm';
import { TaskCard, TaskStatus } from './TaskCard';
import { calendarDate, taskAttribute } from './presentation';

const taskFilters = [
  { name: 'q', label: 'Поиск', type: 'search', placeholder: 'Название задачи' },
  { name: 'type', label: 'Тип', options: taskTypes },
  { name: 'status', label: 'Статус', options: statuses },
  { name: 'creator_id', label: 'ID создателя', type: 'number' },
  { name: 'assignee_id', label: 'ID исполнителя', type: 'number' },
  { name: 'priority', label: 'Приоритет', options: priorities },
  { name: 'severity', label: 'Серьёзность', options: severities },
  { name: 'due_from', label: 'Срок от', type: 'date' },
  { name: 'due_to', label: 'Срок до', type: 'date' },
  { name: 'sort', label: 'Сортировка', options: {
    title: 'Название', created_at: 'Дата создания', updated_at: 'Дата обновления', due_date: 'Срок',
  }, placeholder: 'ID' },
  { name: 'order', label: 'Порядок', options: { desc: 'По убыванию' }, placeholder: 'По возрастанию' },
] as const;

function TaskList({ session, collection, deletedMessage, clearDeletedMessage }: {
  session: Session;
  collection: ReturnType<typeof useListing>;
  deletedMessage: string;
  clearDeletedMessage: () => void;
}) {
  const [revision, setRevision] = useState(0);
  const [creating, setCreating] = useState(false);
  const { data: page, error, loading } = useResource<Page<Task>>(tasksApi, '/tasks', collection.query, revision);
  const action = useAction(session.refresh);
  const actor = session.actor?.id;

  function save(draft: TaskDraft) {
    if (!actor) return;
    void action.run(async () => {
      await tasksApi('/tasks', { method: 'POST', actor, body: createTaskInput(draft) });
      setCreating(false);
      setRevision((value) => value + 1);
    }, 'Задача создана');
  }

  return (
    <>
      <div className="page-heading">
        <h1>Задачи</h1>
        {actor && <button className="primary" onClick={() => {
          clearDeletedMessage();
          action.clear();
          setCreating(true);
        }} disabled={action.busy}>Создать задачу</button>}
      </div>
      {(action.success || deletedMessage) && <Success>{action.success || deletedMessage}</Success>}
      {action.error != null && <ErrorNotice error={action.error} />}
      {actor && creating && <TaskForm key={actor} session={session} busy={action.busy} save={save}
        close={() => { action.clear(); setCreating(false); }} />}
      <section className="card">
        <Filters fields={[...taskFilters]} values={collection.listing.filters} apply={collection.filter} />
        {loading && <Loading />}
        {error != null && <ErrorNotice error={error} retry={() => setRevision((value) => value + 1)} />}
        {page && (
          <>
            {page.items.length === 0 ? <p className="empty">Задачи не найдены</p> : (
              <div className="table-scroll">
                <table>
                  <thead><tr><th>ID</th><th>Название</th><th>Тип</th><th>Статус</th><th>Исполнитель</th><th>Срок</th></tr></thead>
                  <tbody>
                    {page.items.map((task) => {
                      const attribute = taskAttribute(task);
                      return (
                        <tr key={task.id}>
                          <td className="id">#{task.id}</td>
                          <th scope="row"><a href={`#/tasks/${task.id}`}>{task.title}</a></th>
                          <td>{taskTypes[task.type]}{attribute && <small className="table-secondary">{attribute[0]} · {attribute[1]}</small>}</td>
                          <td><TaskStatus status={task.status} /></td>
                          <td>{userName(task.assignee_id, session.users)}</td>
                          <td>{calendarDate(task.due_date)}</td>
                        </tr>
                      );
                    })}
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

export function Tasks({ session, route }: { session: Session; route: string }) {
  const collection = useListing();
  const [deletedMessage, setDeletedMessage] = useState('');
  const id = /^\/tasks\/([1-9]\d*)$/.exec(route)?.[1];
  if (id) return <TaskCard key={id} id={Number(id)} session={session} onDelete={() => {
    if (window.location.hash !== `#/tasks/${id}`) return;
    setDeletedMessage('Задача удалена');
    window.location.hash = '/tasks';
  }} />;

  return <TaskList session={session} collection={collection} deletedMessage={deletedMessage} clearDeletedMessage={() => setDeletedMessage('')} />;
}
