const MINUTE = 60_000;

export const timeAgo = (from: number, now: number): string => {
  const minutes = Math.max(0, Math.floor((now - from) / MINUTE));
  if (minutes === 0) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min ago`;
};

export const formatDate = (time: number): string => (
  new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
);
