/** What to say after an action that took a day or more, so that time never goes by without a word. Null when nothing needs saying. */
const DAY = 24 * 60;
export function passedNotice(o: { msg?: string; /** already announced by the Activity Log */ stored: boolean; minutes: number; seasonBefore: string; season: string; /** what it gave, said even when the log announced the act itself */ notes?: string[] }): string | null {
  if (o.minutes < DAY) return null;
  const days = Math.round(o.minutes / DAY);
  return [o.stored ? '' : o.msg ?? '', `${days === 1 ? 'A day' : `${days} days`} passed.`, o.season === o.seasonBefore ? '' : `It is now ${o.season}.`, ...(o.notes ?? []).slice(0, 3).map(n => `${n.replace(/\.$/, '')}.`)].filter(Boolean).join(' ');
}
