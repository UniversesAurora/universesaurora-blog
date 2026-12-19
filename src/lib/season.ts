// The season a post was written in, by the month in China: spring March to May, summer June to
// August, autumn September to November, winter December to February. The article list groups
// each year's posts by it, and a post's date line names it, each with its colour (palette.ts).
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export const SEASON_NAME: Record<Season, string> = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };

const month = (d: Date) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', month: 'numeric' }).format(d));

export function seasonOf(d: Date): Season {
  const m = month(d);
  return m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
}
