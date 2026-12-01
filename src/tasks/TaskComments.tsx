import { useState } from 'react';
import { tasksApi } from '../api/clients';
import { requestError } from '../api/http';
import type { TaskComment } from '../api/types';
import { type Session, userName } from '../session/useSession';
import { ErrorNotice, Loading, Success } from '../ui/Feedback';
import { useAction } from '../ui/useAction';
import { useResource } from '../ui/useResource';
import { canEditComment, commentText } from './activity';
import { timestamp } from './presentation';

function CommentForm({ initial = '', save, cancel, busy }: {
  initial?: string;
  save: (text: string) => void;
  cancel?: () => void;
  busy: boolean;
}) {
  const [text, setText] = useState(initial);
  return (
    <form className="comment-form" onSubmit={(event) => { event.preventDefault(); save(text); }}>
      <label>{cancel ? 'Редактирование комментария' : 'Новый комментарий'}
        <textarea required rows={3} disabled={busy} value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <div className="actions">
        <button className="primary" disabled={busy}>{cancel ? 'Сохранить' : 'Добавить комментарий'}</button>
        {cancel && <button type="button" disabled={busy} onClick={cancel}>Отмена</button>}
      </div>
    </form>
  );
}

export function TaskComments({ path, session, reloadCard }: { path: string; session: Session; reloadCard: () => void }) {
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<number>();
  const url = `${path}/comments`;
  const { data: comments, error, loading } = useResource<TaskComment[]>(tasksApi, url, undefined, revision);
  const action = useAction(session.refresh);
  const actor = session.actor?.id;
  const reload = () => setRevision((value) => value + 1);

  function write(method: 'POST' | 'PATCH' | 'DELETE', message: string, comment?: TaskComment, text?: string) {
    if (!actor || (comment && !canEditComment(comment, session.actor))) return;
    void action.run(async () => {
      const body = text === undefined ? undefined : { text: commentText(text) };
      await tasksApi(comment ? `${url}/${comment.id}` : url, { method, actor, body });
      setEditing(undefined);
      reload();
    }, message);
  }

  function open(id?: number) {
    action.clear();
    setEditing(id);
  }

  const failedStatus = requestError(action.error).status;
  return (
    <section className="card activity" aria-label="Комментарии">
      <h2>Комментарии</h2>
      {action.success && <Success>{action.success}</Success>}
      {action.error != null && <ErrorNotice error={action.error}
        retry={failedStatus === 403 || failedStatus === 409 ? reloadCard : undefined} />}
      {loading && <Loading />}
      {error != null && <ErrorNotice error={error} retry={reload} />}
      {comments?.length === 0 && <p className="empty">Комментариев пока нет</p>}
      {comments && comments.length > 0 && (
        <ul className="activity-list">
          {comments.map((comment) => {
            const canEdit = canEditComment(comment, session.actor);
            return (
              <li key={comment.id}>
                <strong>{userName(comment.author_id, session.users)}</strong>
                <p className="secondary">
                  <time dateTime={comment.created_at}>{timestamp(comment.created_at)}</time>
                  {comment.updated_at !== comment.created_at && <> · Изменён <time dateTime={comment.updated_at}>{timestamp(comment.updated_at)}</time></>}
                </p>
                {canEdit && editing === comment.id ? (
                  <CommentForm key={actor} initial={comment.text} busy={action.busy}
                    save={(text) => write('PATCH', 'Комментарий изменён', comment, text)} cancel={() => open()} />
                ) : (
                  <>
                    <p className="preserve-lines">{comment.text}</p>
                    {canEdit && <div className="actions">
                      <button disabled={action.busy} onClick={() => open(comment.id)}>Изменить комментарий</button>
                      <button className="danger" disabled={action.busy} onClick={() => {
                        if (window.confirm('Удалить комментарий?')) write('DELETE', 'Комментарий удалён', comment);
                      }}>Удалить комментарий</button>
                    </div>}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {actor && <CommentForm key={`${actor}-${revision}`} busy={action.busy}
        save={(text) => write('POST', 'Комментарий добавлен', undefined, text)} />}
    </section>
  );
}
