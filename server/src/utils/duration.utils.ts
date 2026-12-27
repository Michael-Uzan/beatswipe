export function formatDuration(totalSec: number): string {
  const minutes = Math.floor(totalSec / 60);
  const seconds = String(Math.round(totalSec % 60)).padStart(2, '0');

  return `${minutes}:${seconds}`;
}
