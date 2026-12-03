// Demo-only store for inspections submitted from /halal/inspeksi.
// In production these rows are appended to the "Batches" Google Sheets tab
// and the evidence photos go to the slaughterhouse's Drive folder.
const KEY = 'quartal.inspections';

export function listInspections() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

export function saveInspection(batch) {
  const list = listInspections().filter(b => b.code !== batch.code);
  try { localStorage.setItem(KEY, JSON.stringify([batch, ...list].slice(0, 50))); } catch {}
}

export function findInspection(code) {
  const c = String(code).trim().toUpperCase();
  return listInspections().find(b => b.code === c) || null;
}
