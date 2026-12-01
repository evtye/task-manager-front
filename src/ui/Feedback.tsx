import { requestError } from '../api/http';

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  const { status, code, message, requestId, details } = requestError(error);
  return (
    <div className="notice notice-error" role="alert">
      {status && <span className="error-code">{status} {code}</span>}
      <strong>{message}</strong>
      {details.length > 0 && (
        <ul>{details.map(({ field, message }, index) => <li key={index}>{field} — {message}</li>)}</ul>
      )}
      {requestId && <small>Request ID <code>{requestId}</code></small>}
      {retry && <button type="button" onClick={retry}>Обновить</button>}
    </div>
  );
}

export function Success({ children }: { children: string }) {
  return <p className="notice notice-success" role="status">{children}</p>;
}

export function Loading({ children = 'Загрузка…' }: { children?: string }) {
  return <p className="empty" role="status">{children}</p>;
}
