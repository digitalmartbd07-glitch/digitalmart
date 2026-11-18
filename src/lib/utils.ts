export function cn(...values: (string | false | null | undefined)[]) {
  return values.filter(Boolean).join(" ");
}

export function formatCount(value: number) {
  return value > 999 ? `${(value / 1000).toFixed(1)}k` : String(value);
}
