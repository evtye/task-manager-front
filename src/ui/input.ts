export function checkedText(value: string, label: string, min: number, max: number) {
  const length = Array.from(value).length;
  if (length < min || length > max || value.includes('\0')) {
    throw new Error(`${label} — от ${min} до ${max} символов. Нулевой символ запрещён.`);
  }
  return value;
}

export function changedFields<T extends object>(input: T, original?: T): Partial<T> {
  if (!original) return input;
  const result: Partial<T> = {};
  for (const key of Object.keys(input) as (keyof T)[]) {
    if (input[key] !== original[key]) result[key] = input[key];
  }
  return result;
}
