/** The page buttons to show: first and last always, the current page and its neighbours, "..." for gaps. */
export function getPageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const items: (number | string)[] = [1];
  if (current > 3) items.push("...");
  else items.push(2);
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) items.push(i);
  if (current < total - 2) items.push("...");
  else if (total - 1 > current) items.push(total - 1);
  if (!items.includes(total)) items.push(total);
  // Drop repeated page numbers, but keep both "..." when there are two gaps.
  return items.filter((item, i) => typeof item !== "number" || items.indexOf(item) === i);
}
