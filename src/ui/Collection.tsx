import { useState } from 'react';
import type { Page } from '../api/types';

export interface Listing {
  filters: Record<string, string>;
  limit: number;
  offset: number;
}

export function useListing() {
  const [listing, setListing] = useState<Listing>({ filters: {}, limit: 20, offset: 0 });
  return {
    listing,
    query: { ...listing.filters, limit: listing.limit, offset: listing.offset },
    filter: (filters: Listing['filters']) => setListing((value) => ({ ...value, filters, offset: 0 })),
    paginate: (limit: number, offset: number) => setListing((value) => ({ ...value, limit, offset })),
  };
}

interface FilterField {
  name: string;
  label: string;
  type?: 'search' | 'number' | 'date';
  options?: Record<string, string>;
  placeholder?: string;
}

export function Filters({ fields, values, apply }: {
  fields: FilterField[];
  values: Listing['filters'];
  apply: (values: Listing['filters']) => void;
}) {
  const [draft, setDraft] = useState(values);
  return (
    <form className="filters" onSubmit={(event) => { event.preventDefault(); apply(draft); }}>
      <div className="filter-grid">
        {fields.map(({ name, label, type, options, placeholder }) => {
          const change = (value: string) => setDraft((previous) => ({ ...previous, [name]: value }));
          return (
            <label key={name}>
              {label}
              {options ? (
                <select value={draft[name] ?? ''} onChange={(event) => change(event.target.value)}>
                  <option value="">{placeholder ?? 'Все'}</option>
                  {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                </select>
              ) : (
                <input type={type} value={draft[name] ?? ''} placeholder={placeholder}
                  min={type === 'number' ? 1 : undefined} max={type === 'number' ? 2147483647 : undefined}
                  onChange={(event) => change(event.target.value)} />
              )}
            </label>
          );
        })}
      </div>
      <div className="actions">
        <button type="submit">Применить</button>
        <button type="button" className="quiet" onClick={() => { setDraft({}); apply({}); }}>Сбросить</button>
      </div>
    </form>
  );
}

export function Pagination({ page, change }: {
  page: Page<unknown>;
  change: (limit: number, offset: number) => void;
}) {
  const { total, limit, offset, items } = page;
  const first = items.length ? offset + 1 : 0;
  return (
    <div className="pagination">
      <span>{first}–{first ? offset + items.length : 0} из {total}</span>
      <label>На странице
        <select value={limit} onChange={(event) => change(Number(event.target.value), 0)}>
          {[2, 5, 10, 20, 50, 100].map((size) => <option key={size}>{size}</option>)}
        </select>
      </label>
      <div className="actions">
        <button disabled={offset === 0} onClick={() => change(limit, Math.min(Math.max(0, offset - limit), Math.floor(Math.max(0, total - 1) / limit) * limit))}>Назад</button>
        <button disabled={offset + limit >= total} onClick={() => change(limit, offset + limit)}>Далее</button>
      </div>
    </div>
  );
}
