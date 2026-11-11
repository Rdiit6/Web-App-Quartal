// Data access layer. Today it reads mock data; swap these functions for
// Google Sheets API calls later (the pages already use `revalidate = 60` ISR).
import { ANIMALS, STAGES } from './data';

export async function getAnimals() {
  return ANIMALS;
}

export async function getAnimal(id) {
  return ANIMALS.find(a => a.id.toLowerCase() === String(id).toLowerCase()) || null;
}

export async function getStats() {
  const total = ANIMALS.length;
  const completed = ANIMALS.filter(a => a.stage >= STAGES.length).length;
  const progress = ANIMALS.reduce((s, a) => s + a.stage / STAGES.length, 0) / total;
  const weight = ANIMALS.reduce((s, a) => s + a.liveWeight, 0);
  const byType = ANIMALS.reduce((m, a) => ({ ...m, [a.type]: (m[a.type] || 0) + 1 }), {});
  return { total, completed, percent: Math.round(progress * 100), weight, byType };
}
