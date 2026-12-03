// Hijri calendar helpers for switching Quartal between its two modes.
// Uses the browser/Node Intl Umm al-Qura calendar. Indonesia sets Idul Adha
// by Kemenag's sidang isbat, which can differ by a day, so the qurban window
// is padded (1–13 Dhul Hijjah plus the 10 days of preparation before it).

export const HIJRI_MONTHS = [
  'Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Akhir', 'Jumada al-Ula', 'Jumada al-Akhirah',
  'Rajab', 'Shaban', 'Ramadan', 'Shawwal', 'Dhul Qadah', 'Dhul Hijjah',
];

let fmt;
function formatter() {
  if (!fmt) {
    fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jakarta',
    });
  }
  return fmt;
}

export function hijri(date = new Date()) {
  try {
    const parts = formatter().formatToParts(date);
    const get = t => parseInt(parts.find(p => p.type === t)?.value, 10);
    const day = get('day'), month = get('month'), year = get('year') || get('relatedYear');
    if (!day || !month || !year) return null;
    return { day, month, year, monthName: HIJRI_MONTHS[month - 1], label: `${day} ${HIJRI_MONTHS[month - 1]} ${year} H` };
  } catch {
    return null;
  }
}

// Days until the next 10 Dhul Hijjah (Idul Adha), and its Hijri year.
export function nextEidAdha(date = new Date()) {
  const DAY = 864e5;
  for (let i = 0; i < 400; i++) {
    const h = hijri(new Date(date.getTime() + i * DAY));
    if (h && h.month === 12 && h.day === 10) return { days: i, year: h.year, date: new Date(date.getTime() + i * DAY) };
  }
  return null;
}

// 'qurban'  – 1–13 Dhul Hijjah: animals are being slaughtered and tracked live
// 'prep'    – the 10 days before 1 Dhul Hijjah: registration and animal intake
// 'halal'   – the rest of the year: slaughterhouse halal monitoring
export function getSeason(date = new Date()) {
  const h = hijri(date);
  const eid = nextEidAdha(date);
  if (!h) return { mode: 'halal', hijri: null, eid };
  if (h.month === 12 && h.day <= 13) return { mode: 'qurban', hijri: h, eid };
  if (eid && eid.days <= 19) return { mode: 'prep', hijri: h, eid };
  return { mode: 'halal', hijri: h, eid };
}
