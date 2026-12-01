export function chooseActor(users: { id: number; is_active: boolean }[], selected: number | null) {
  const active = users.filter((user) => user.is_active);
  if (active.some((user) => user.id === selected)) return selected;
  return active.reduce<number | null>((first, user) => Math.min(first ?? user.id, user.id), null);
}
