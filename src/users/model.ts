import type { User, UserInput } from '../api/types.ts';
import { changedFields, checkedText } from '../ui/input.ts';

export function canManageUsers(actor?: User) {
  return actor?.is_active === true && actor.role === 'admin';
}

export function userInput(draft: UserInput): UserInput;
export function userInput(draft: UserInput, original: UserInput): Partial<UserInput>;
export function userInput(draft: UserInput, original?: UserInput) {
  const email = checkedText(draft.email.trim().toLowerCase(), 'Email', 3, 254);
  if (!/^[^\s@<>,;()]+@[^\s@<>,;()]+$/u.test(email)) {
    throw new Error('Email — введите один почтовый адрес.');
  }
  const input: UserInput = {
    first_name: checkedText(draft.first_name.trim(), 'Имя', 1, 80),
    last_name: checkedText(draft.last_name.trim(), 'Фамилия', 1, 80),
    email,
    role: draft.role,
    is_active: draft.is_active,
  };
  return changedFields(input, original);
}
