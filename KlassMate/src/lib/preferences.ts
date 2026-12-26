export type Appearance = 'system' | 'light' | 'dark';
export type ReadingSize = 'standard' | 'large' | 'larger';
export type Avatar = 'initial' | 'book' | 'sprout' | 'atom' | 'rocket';
export type ReadingPosition = { part: number; offset: number; total: number };
export type Preferences = {
  appearance: Appearance; readingSize: ReadingSize; layout: 'grid' | 'list';
  reading: Record<string, ReadingPosition>; quiz: Record<string, string>; topics: Record<string, string>;
};
export const defaultPreferences: Preferences = { appearance: 'system', readingSize: 'standard', layout: 'grid', reading: {}, quiz: {}, topics: {} };
export const preferenceKey = (userId: string) => `klassmate:learner:${userId}:preferences:v1`;
export function parsePreferences(raw: string | null): Preferences {
  try {
    const value = JSON.parse(raw ?? '{}');
    const reading: Preferences['reading'] = {};
    for (const [key, pos] of Object.entries(value.reading ?? {})) {
      const p = pos as ReadingPosition;
      if (p && Number.isInteger(p.part) && p.part >= 0 && Number.isFinite(p.offset) && p.offset >= 0 && Number.isInteger(p.total) && p.total > 0)
        reading[key] = { part: Math.min(p.part, p.total - 1), offset: p.offset, total: p.total };
    }
    const strings = (v: unknown) => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([, s]) => typeof s === 'string')) as Record<string, string>;
    return {
      appearance: ['system', 'light', 'dark'].includes(value.appearance) ? value.appearance : 'system',
      readingSize: ['standard', 'large', 'larger'].includes(value.readingSize) ? value.readingSize : 'standard',
      layout: value.layout === 'list' ? 'list' : 'grid', reading, quiz: strings(value.quiz), topics: strings(value.topics),
    };
  } catch { return { ...defaultPreferences }; }
}
export function validateDisplayName(value: string) {
  const name = value.trim();
  return name.length < 1 || name.length > 50 || /[\u0000-\u001f\u007f]/.test(name) ? 'Use a display name of 1–50 characters.' : null;
}
export function readingSizes(size: ReadingSize) {
  return size === 'larger' ? { body: 21, secondary: 20, question: 25 } : size === 'large' ? { body: 19, secondary: 18, question: 23 } : { body: 16, secondary: 15, question: 20 };
}
