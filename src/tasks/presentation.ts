import { priorities, severities, type Task } from '../api/types.ts';

export function taskAttribute(task: Task) {
  if (task.type === 'task') return ['Приоритет', priorities[task.priority]] as const;
  if (task.type === 'bug') return ['Серьёзность', severities[task.severity]] as const;
  return undefined;
}

const dateFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeZone: 'UTC' });
const timestampFormat = new Intl.DateTimeFormat('ru', { dateStyle: 'medium', timeStyle: 'short' });

export function calendarDate(value: string | null) {
  return value ? dateFormat.format(new Date(value)) : 'Без срока';
}

export function timestamp(value: string) {
  return timestampFormat.format(new Date(value));
}
