export function formatExperience(years: number, months = 0): string {
  const y = Number(years || 0);
  const m = Number(months || 0);
  if (y <= 0 && m <= 0) return 'Fresher';
  const parts: string[] = [];
  if (y > 0) parts.push(`${y} ${y === 1 ? 'yr' : 'yrs'}`);
  if (m > 0) parts.push(`${m} ${m === 1 ? 'mo' : 'mos'}`);
  return parts.join(' ');
}
