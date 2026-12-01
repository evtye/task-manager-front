import { useState } from 'react';
import { priorities, severities, taskTypes, type Task } from '../api/types';
import { type Session, userName } from '../session/useSession';
import { type TaskDraft, taskDraft, withTaskType } from './editor';

export function TaskForm({ task, session, busy, save, close }: {
  task?: Task;
  session: Session;
  busy: boolean;
  save: (draft: TaskDraft) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(() => taskDraft(task));
  function update<K extends keyof TaskDraft>(field: K, value: TaskDraft[K]) {
    setDraft((previous) => ({ ...previous, [field]: value }));
  }

  const currentAssignee = Number(draft.assignee_id);
  const unavailable = currentAssignee > 0 && !session.active.some((user) => user.id === currentAssignee);
  return (
    <form className="card editor" onSubmit={(event) => { event.preventDefault(); save(draft); }}>
      <h2>{task ? 'Редактировать задачу' : 'Новая задача'}</h2>
      <fieldset disabled={busy} className="form-grid">
        <label>Тип
          <select value={draft.type} disabled={!!task} onChange={(event) => {
            const type = event.target.value as TaskDraft['type'];
            setDraft((previous) => withTaskType(previous, type));
          }}>
            {Object.entries(taskTypes).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {draft.type === 'task' && (
          <label>Приоритет
            <select required value={draft.priority} onChange={(event) => update('priority', event.target.value as TaskDraft['priority'])}>
              <option value="">Выберите приоритет</option>
              {Object.entries(priorities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        {draft.type === 'bug' && (
          <label>Серьёзность
            <select required value={draft.severity} onChange={(event) => update('severity', event.target.value as TaskDraft['severity'])}>
              <option value="">Выберите серьёзность</option>
              {Object.entries(severities).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
            </select>
          </label>
        )}
        <label className="wide">Название
          <input required value={draft.title} onChange={(event) => update('title', event.target.value)} />
        </label>
        <label className="wide">Описание
          <textarea rows={3} value={draft.description} onChange={(event) => update('description', event.target.value)} />
        </label>
        <label>Исполнитель
          <select value={draft.assignee_id} onChange={(event) => update('assignee_id', event.target.value)}>
            <option value="">Не назначен</option>
            {unavailable && <option value={draft.assignee_id} disabled>{userName(currentAssignee, session.users)} · недоступен</option>}
            {session.active.map((user) => <option key={user.id} value={user.id}>{userName(user.id, [user])} · #{user.id}</option>)}
          </select>
        </label>
        <label>Срок
          <input type="date" max="9999-12-31" value={draft.due_date} onChange={(event) => update('due_date', event.target.value)} />
        </label>
      </fieldset>
      <div className="actions">
        <button className="primary" disabled={busy}>Сохранить</button>
        <button type="button" disabled={busy} onClick={close}>Отмена</button>
      </div>
    </form>
  );
}
