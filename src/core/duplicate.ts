/**
 * Duplicate message filter.
 * Prevents the same message from being processed twice within a short time window.
 */

export interface RecentMessage {
  text: string;
  time: Date;
}

const DUPLICATE_WINDOW_MS = 10_000; // 10 seconds

/**
 * Check if a message is a duplicate of one received recently.
 * @param message - The message text to check
 * @param recent - Array of recently received messages with timestamps
 * @returns true if the message is a duplicate within the time window
 */
export function isDuplicate(message: string, recent: RecentMessage[]): boolean {
  const now = Date.now();
  
  for (const entry of recent) {
    const age = now - entry.time.getTime();
    if (age <= DUPLICATE_WINDOW_MS && entry.text === message) {
      return true;
    }
  }
  
  return false;
}
