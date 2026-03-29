/**
 * Human-friendly relative labels for calendar dates (YYYY-MM-DD or Date).
 */
export function formatRelativeDay(dateInput) {
  if (!dateInput) return '';
  const d =
    typeof dateInput === 'string'
      ? new Date(dateInput.slice(0, 10) + 'T12:00:00')
      : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(d);
  target.setHours(0, 0, 0, 0);
  const diffMs = target.getTime() - today.getTime();
  const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return 'Today';
  if (diffDays === -1) return 'Yesterday';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < -1 && diffDays >= -7) return `${-diffDays} days ago`;
  if (diffDays > 1 && diffDays <= 7) return `In ${diffDays} days`;
  return '';
}
