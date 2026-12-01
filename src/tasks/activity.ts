import type { Status, Task, TaskComment, User } from '../api/types.ts';
import { checkedText } from '../ui/input.ts';

const transitions: Record<Status, readonly Status[]> = {
  new: ['in_progress', 'cancelled'],
  in_progress: ['done', 'cancelled'],
  done: [],
  cancelled: [],
};

export function allowedTransitions(task: Pick<Task, 'status' | 'creator_id' | 'assignee_id'>, actor?: User) {
  if (!actor?.is_active) return [];
  const authorized = actor.role === 'admin' || actor.id === task.creator_id || actor.id === task.assignee_id;
  return authorized ? transitions[task.status] : [];
}

export function canEditComment(comment: Pick<TaskComment, 'author_id'>, actor?: User) {
  return actor?.is_active === true && (actor.role === 'admin' || actor.id === comment.author_id);
}

export function commentText(text: string) {
  return checkedText(text.trim(), 'Комментарий', 1, 2000);
}
