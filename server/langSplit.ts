// The texts of a language are split in two files when the site is built (vite.config.ts): the words of the site itself
// (?core), which every translated page waits for, and the long texts of the lessons and the champions (?more), which only
// their own pages wait for. The dictionaries in src/i18n/lang stay whole; this only decides which file a text goes to.
import fs from 'node:fs';
import path from 'node:path';

const CONTENT_DIRS = ['src/theory', 'src/legends'];

function sources(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'i18n' ? [] : sources(full);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

const read = (files: string[]) =>
  files.map((file) => fs.readFileSync(file, 'utf8')).join('\n').replace(/\\(['"`])/g, '$1').replace(/&apos;/g, "'").replace(/\s+/g, ' ');

/** True for a text that stands in the lessons or the champions and nowhere else in the site. When in doubt it is a word of the site. */
export function contentTest(root: string): (key: string) => boolean {
  const dirs = CONTENT_DIRS.map((dir) => path.join(root, dir));
  const all = sources(path.join(root, 'src'));
  const isContent = (file: string) => dirs.some((dir) => file.startsWith(dir + path.sep));
  const content = read(all.filter(isContent));
  const site = read(all.filter((file) => !isContent(file)));
  const known = new Map<string, boolean>(); // the keys are the same in every language
  return (key) => {
    let answer = known.get(key);
    if (answer === undefined) known.set(key, (answer = content.includes(key) && !site.includes(key)));
    return answer;
  };
}

export function splitDictionary(dict: Record<string, string>, isContent: (key: string) => boolean) {
  const core: Record<string, string> = {};
  const more: Record<string, string> = {};
  for (const [key, value] of Object.entries(dict)) (isContent(key) ? more : core)[key] = value;
  return { core, more };
}
