import { useState } from 'react';
import { tasksApi } from '../api/clients';
import { statuses, type StatusChange } from '../api/types';
import { type Session, userName } from '../session/useSession';
import { ErrorNotice, Loading } from '../ui/Feedback';
import { useResource } from '../ui/useResource';
import { timestamp } from './presentation';

export function TaskHistory({ path, session }: { path: string; session: Session }) {
  const [revision, setRevision] = useState(0);
  const { data, error, loading } = useResource<StatusChange[]>(tasksApi, `${path}/history`, undefined, revision);
  return (
    <section className="card activity" aria-label="История статусов">
      <h2>История статусов</h2>
      {loading && <Loading />}
      {error != null && <ErrorNotice error={error} retry={() => setRevision((value) => value + 1)} />}
      {data?.length === 0 && <p className="empty">История пуста</p>}
      {data && data.length > 0 && (
        <ol className="activity-list timeline">
          {data.map((record) => (
            <li key={record.id}>
              <strong>{record.old_status === null ? 'Создание' : statuses[record.old_status]} → {statuses[record.new_status]}</strong>
              <p className="secondary">{userName(record.changed_by, session.users)} · <time dateTime={record.created_at}>{timestamp(record.created_at)}</time></p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
