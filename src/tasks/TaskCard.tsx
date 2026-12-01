import { useState } from 'react';
import { tasksApi } from '../api/clients';
import { requestError } from '../api/http';
import { statuses, taskTypes, type Status, type Task } from '../api/types';
import { type Session, userName } from '../session/useSession';
import { ErrorNotice, Loading, Success } from '../ui/Feedback';
import { useAction } from '../ui/useAction';
import { useResource } from '../ui/useResource';
import { allowedTransitions } from './activity';
import { TaskComments } from './TaskComments';
import { TaskHistory } from './TaskHistory';
import { canEditTask, taskPatch, type TaskDraft } from './editor';
import { TaskForm } from './TaskForm';
import { calendarDate, taskAttribute, timestamp } from './presentation';

export function TaskStatus({ status }: { status: Task['status'] }) {
  return <span className={`badge badge-${status}`}>{statuses[status]}</span>;
}

export function TaskDetails({ task, session }: { task: Task; session: Session }) {
  const attribute = taskAttribute(task);
  return (
    <section className="card task-details" aria-label="Параметры задачи">
      <dl className="metadata">
        <div><dt>Тип</dt><dd>{taskTypes[task.type]}</dd></div>
        <div><dt>Статус</dt><dd><TaskStatus status={task.status} /></dd></div>
        <div><dt>Создатель</dt><dd>{userName(task.creator_id, session.users)}</dd></div>
        <div><dt>Исполнитель</dt><dd>{userName(task.assignee_id, session.users)}</dd></div>
        <div><dt>Срок</dt><dd>{calendarDate(task.due_date)}</dd></div>
        {attribute && <div><dt>{attribute[0]}</dt><dd>{attribute[1]}</dd></div>}
        <div><dt>Создана</dt><dd>{timestamp(task.created_at)}</dd></div>
        <div><dt>Обновлена</dt><dd>{timestamp(task.updated_at)}</dd></div>
      </dl>
      <h2>Описание</h2>
      <p className="preserve-lines">{task.description || 'Без описания'}</p>
    </section>
  );
}

export function TaskCard({ id, session, onDelete }: { id: number; session: Session; onDelete: () => void }) {
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(false);
  const [nextStatus, setNextStatus] = useState<Status | ''>('');
  const path = `/tasks/${id}`;
  const { data: task, error, loading } = useResource<Task>(tasksApi, path, undefined, revision);
  const action = useAction(session.refresh);
  const actor = session.actor?.id;
  const reload = () => setRevision((value) => value + 1);
  const canEdit = !!task && canEditTask(task, session.actor);
  const transitions = task ? allowedTransitions(task, session.actor) : [];
  const selectedStatus = nextStatus && transitions.includes(nextStatus) ? nextStatus : '';
  const failedStatus = requestError(action.error).status;

  function reloadCard() {
    setEditing(false);
    setNextStatus('');
    action.clear();
    session.refresh();
    reload();
  }

  function changeStatus() {
    if (!actor || !selectedStatus) return;
    void action.run(async () => {
      await tasksApi(`${path}/status`, { method: 'PATCH', actor, body: { status: selectedStatus } });
      setNextStatus('');
      setEditing(false);
      reload();
    }, 'Статус изменён');
  }

  function save(draft: TaskDraft) {
    if (!task || !actor || !canEdit) return;
    void action.run(async () => {
      await tasksApi(path, { method: 'PATCH', actor, body: taskPatch(draft, task) });
      setEditing(false);
      reload();
    }, 'Задача изменена');
  }

  function remove() {
    if (!actor || !canEdit || !window.confirm(`Удалить задачу «${task?.title}»?`)) return;
    void action.run(async () => {
      await tasksApi(path, { method: 'DELETE', actor });
      onDelete();
    }, '');
  }

  return (
    <>
      <a className="back-link" href="#/tasks">К списку задач</a>
      {action.success && <Success>{action.success}</Success>}
      {action.error != null && <ErrorNotice error={action.error}
        retry={failedStatus === 403 || failedStatus === 409 ? reloadCard : undefined} />}
      {loading && <Loading />}
      {error != null && <ErrorNotice error={error} retry={reload} />}
      {task && (
        <>
          <div className="page-heading">
            <div><p className="id">Задача #{id}</p><h1>{task.title}</h1></div>
            {canEdit && <div className="actions">
              <button disabled={action.busy} onClick={() => { action.clear(); setEditing(true); }}>Редактировать</button>
              <button className="danger" disabled={action.busy} onClick={remove}>Удалить задачу</button>
            </div>}
          </div>
          {canEdit && editing && <TaskForm key={actor} task={task} session={session} busy={action.busy}
            save={save} close={() => { action.clear(); setEditing(false); }} />}
          <TaskDetails task={task} session={session} />
          {transitions.length > 0 && (
            <form className="card status-form" onSubmit={(event) => { event.preventDefault(); changeStatus(); }}>
              <label>Следующий статус
                <select value={selectedStatus} disabled={action.busy} onChange={(event) => setNextStatus(event.target.value as Status | '')}>
                  <option value="">Выберите статус</option>
                  {transitions.map((status) => <option key={status} value={status}>{statuses[status]}</option>)}
                </select>
              </label>
              <button className="primary" disabled={!selectedStatus || action.busy}>Изменить статус</button>
            </form>
          )}
          <div className="detail-grid">
            <TaskComments path={path} session={session} reloadCard={reloadCard} />
            <TaskHistory path={path} session={session} />
          </div>
        </>
      )}
    </>
  );
}
