export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export const roles = { admin: 'Администратор', employee: 'Сотрудник' } as const;

export interface UserInput {
  first_name: string;
  last_name: string;
  email: string;
  role: keyof typeof roles;
  is_active: boolean;
}

export interface User extends UserInput {
  id: number;
  created_at: string;
  updated_at: string;
}

export const taskTypes = { task: 'Задача', bug: 'Ошибка', assignment: 'Поручение' } as const;
export const statuses = { new: 'Новая', in_progress: 'В работе', done: 'Завершена', cancelled: 'Отменена' } as const;
export const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий', critical: 'Критический' } as const;
export const severities = {
  trivial: 'Незначительная', minor: 'Низкая', major: 'Существенная', critical: 'Критическая', blocker: 'Блокирующая',
} as const;

export type TaskType = keyof typeof taskTypes;
export type Status = keyof typeof statuses;
export type Priority = keyof typeof priorities;
export type Severity = keyof typeof severities;

export interface TaskFields {
  title: string;
  description: string;
  assignee_id: number | null;
  due_date: string | null;
}

type TaskVariant =
  | { type: 'task'; priority: Priority }
  | { type: 'bug'; severity: Severity }
  | { type: 'assignment' };

export type CreateTask = TaskFields & TaskVariant;
export type TaskUpdate = Partial<TaskFields & { priority: Priority; severity: Severity }>;
export type Task = CreateTask & {
  id: number;
  status: Status;
  creator_id: number;
  created_at: string;
  updated_at: string;
};

export interface StatusChange {
  id: number;
  task_id: number;
  old_status: Status | null;
  new_status: Status;
  changed_by: number;
  created_at: string;
}

export interface TaskComment {
  id: number;
  task_id: number;
  author_id: number;
  text: string;
  created_at: string;
  updated_at: string;
}
