// Fixed-window limiter kept in memory. On serverless each instance counts on
// its own, so this slows abuse down; it is not a hard guarantee.
export const createRateLimiter = (max: number, windowMs: number) => {
  const windows = new Map<number, { start: number; count: number }>();

  return (userId: number, now: number = Date.now()): boolean => {
    const current = windows.get(userId);
    if (!current || now - current.start >= windowMs) {
      windows.set(userId, { start: now, count: 1 });
      return true;
    }
    if (current.count >= max) return false;
    current.count += 1;
    return true;
  };
};
