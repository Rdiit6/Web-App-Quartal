// Monday–Sunday week boundaries in WIB (UTC+7), used for duplicate-claim checks.
const WIB = 7 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export function weekRangeWIB(date = new Date()) {
  const local = new Date(date.getTime() + WIB);           // shift to WIB wall-clock
  const dow = (local.getUTCDay() + 6) % 7;                 // 0 = Monday
  const mondayLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - dow * DAY;
  const start = new Date(mondayLocal - WIB);
  const end = new Date(mondayLocal + 7 * DAY - WIB - 1);
  return { start, end };
}

export function isSameWeekWIB(a, b) {
  return weekRangeWIB(a).start.getTime() === weekRangeWIB(b).start.getTime();
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function wib(d) { return new Date(d.getTime() + WIB); }

export function fmtDayTimeWIB(d) {
  const l = wib(d);
  return `${DAYS[l.getUTCDay()]} ${l.getUTCDate()} ${MONTHS[l.getUTCMonth()]} · ${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')} WIB`;
}

export function fmtTimeWIB(d) {
  const l = wib(d);
  return `${String(l.getUTCHours()).padStart(2, '0')}:${String(l.getUTCMinutes()).padStart(2, '0')} WIB`;
}

export function fmtWeekWIB(d = new Date()) {
  const { start, end } = weekRangeWIB(d);
  const s = wib(start), e = wib(end);
  return `${s.getUTCDate()} ${MONTHS[s.getUTCMonth()]} – ${e.getUTCDate()} ${MONTHS[e.getUTCMonth()]}`;
}
