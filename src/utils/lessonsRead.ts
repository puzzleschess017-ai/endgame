// Which lessons (theory and guides) were read, for the course path on their index pages: a set of lesson addresses
// ("/tactics/fork"). A lesson counts as read once it is opened. Synced with the account (src/sync/data.ts, kind "set").

export const LESSONS_READ_KEY = 'ctg_lessons_read_v1';
export const LESSONS_READ_LIMIT = 500;

export function parseRead(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((x): x is string => typeof x === 'string' && x.startsWith('/') && x.length < 120))].slice(-LESSONS_READ_LIMIT);
}

export function loadRead(): Set<string> {
  try {
    const raw = localStorage.getItem(LESSONS_READ_KEY);
    return new Set(parseRead(raw ? JSON.parse(raw) : null));
  } catch {
    return new Set();
  }
}

export function markRead(path: string): void {
  try {
    const read = loadRead();
    if (read.has(path)) return;
    read.add(path);
    localStorage.setItem(LESSONS_READ_KEY, JSON.stringify(parseRead([...read])));
  } catch {
    // storage blocked: the path shows the lesson as unread
  }
}

/** Two copies: every lesson read on either side is read. */
export function mergeRead(a: unknown, b: unknown): string[] {
  return parseRead([...parseRead(a), ...parseRead(b)]);
}

/** The lesson to read next: the first one not read yet, in the order of the path. */
export function nextUnread(paths: string[], read: Set<string>): string | null {
  return paths.find((p) => !read.has(p)) ?? null;
}
