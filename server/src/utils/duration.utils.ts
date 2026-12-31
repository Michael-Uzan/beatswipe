export function formatDuration(totalSec: number): string {
  const minutes = Math.floor(totalSec / 60);
  const seconds = String(Math.round(totalSec % 60)).padStart(2, '0');

  return `${minutes}:${seconds}`;
}

function counted(count: number, unit: string): string {
  return count === 1 ? `1 ${unit}` : `${count} ${unit}s`;
}

// 20 -> "20 minutes", 190 -> "3 hours 10 minutes".
export function formatSpan(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const hourPart = hours > 0 ? [counted(hours, 'hour')] : [];
  const minutePart = minutes > 0 || hours === 0 ? [counted(minutes, 'minute')] : [];

  return [...hourPart, ...minutePart].join(' ');
}
