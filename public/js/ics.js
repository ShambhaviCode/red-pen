// Reminders for any calendar app: a refund that is due, a renewal, a payday. This only writes the text of the file.

const flat = (day) => day.replaceAll('-', ''), clean = (s) => s.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ');
const stamp = (t) => `${new Date(t).toISOString().replace(/[-:]|\.\d+/g, '')}`;
const after = (day) => new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);

/** Every month on that day, and on the last day when a month is too short for it. */
export const monthly = (d) => (d > 28 ? `FREQ=MONTHLY;BYMONTHDAY=${Array.from({ length: d - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : `FREQ=MONTHLY;BYMONTHDAY=${d}`);

/** day (YYYY-MM-DD) for a whole-day entry that rings at 9 in the morning, or at (a time) for an exact one. */
export function calendarText({ id, day, at, title, rule }, now = Date.now()) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Red Pen//EN', 'BEGIN:VEVENT', `UID:${id}@redpen`, `DTSTAMP:${stamp(now)}`,
    ...(at ? [`DTSTART:${stamp(at)}`, `DTEND:${stamp(at + 15 * 60e3)}`] : [`DTSTART;VALUE=DATE:${flat(day)}`, `DTEND;VALUE=DATE:${flat(after(day))}`]),
    ...(rule ? [`RRULE:${rule}`] : []), `SUMMARY:${clean(title)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Red Pen', at ? 'TRIGGER:PT0M' : 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
