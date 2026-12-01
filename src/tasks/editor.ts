import {
  priorities, severities, type CreateTask, type Priority, type Severity, type Task,
  type TaskFields, type TaskType, type TaskUpdate, type User,
} from '../api/types.ts';
import { changedFields, checkedText } from '../ui/input.ts';

export interface TaskDraft {
  type: TaskType;
  title: string;
  description: string;
  assignee_id: string;
  due_date: string;
  priority: Priority | '';
  severity: Severity | '';
}

export function taskDraft(task?: Task): TaskDraft {
  return {
    type: task?.type ?? 'task',
    title: task?.title ?? '',
    description: task?.description ?? '',
    assignee_id: task?.assignee_id?.toString() ?? '',
    due_date: task?.due_date ?? '',
    priority: task?.type === 'task' ? task.priority : '',
    severity: task?.type === 'bug' ? task.severity : '',
  };
}

export function withTaskType(draft: TaskDraft, type: TaskType): TaskDraft {
  return {
    ...draft,
    type,
    priority: type === 'task' ? draft.priority : '',
    severity: type === 'bug' ? draft.severity : '',
  };
}

export function createTaskInput(draft: TaskDraft): CreateTask {
  const title = checkedText(draft.title.trim(), 'Название', 1, 200);
  const description = checkedText(draft.description, 'Описание', 0, 5000);
  const assignee = draft.assignee_id === '' ? null : Number(draft.assignee_id);
  if (assignee !== null && (!Number.isInteger(assignee) || assignee < 1 || assignee > 2147483647)) {
    throw new Error('Исполнитель — выберите пользователя из списка.');
  }
  const dueDate = draft.due_date || null;
  if (dueDate) {
    const parsed = new Date(dueDate);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== dueDate || dueDate.startsWith('0000')) {
      throw new Error('Срок — укажите корректную календарную дату.');
    }
  }

  const fields: TaskFields = { title, description, assignee_id: assignee, due_date: dueDate };
  if (draft.type === 'task') {
    if (!Object.hasOwn(priorities, draft.priority)) throw new Error('Выберите приоритет.');
    return { ...fields, type: 'task', priority: draft.priority as Priority };
  }
  if (draft.type === 'bug') {
    if (!Object.hasOwn(severities, draft.severity)) throw new Error('Выберите серьёзность.');
    return { ...fields, type: 'bug', severity: draft.severity as Severity };
  }
  return { ...fields, type: 'assignment' };
}

export function taskPatch(draft: TaskDraft, task: Task): TaskUpdate {
  const { type: _type, ...fields } = createTaskInput({ ...draft, type: task.type });
  const patch = changedFields(fields, task);
  if (!Object.keys(patch).length) throw new Error('Измените хотя бы одно поле.');
  return patch;
}

export function canEditTask(task: Pick<Task, 'creator_id'>, actor?: User) {
  return actor?.is_active === true && (actor.id === task.creator_id || actor.role === 'admin');
}
