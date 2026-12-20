import { api } from './api';

export const MEDICINE_CATEGORIES = [
  'All',
  'Analgesic',
  'Antibiotic',
  'Antihistamine',
  'Antipyretic',
  'Antidiabetic',
  'Antihypertensive',
  'Proton Pump Inhibitor',
  'Cough',
  'Vitamin',
];

export const POPULAR_VERIFIED_QUERIES = [
  'Acetaminophen',
  'Ibuprofen',
  'Metformin',
  'Amoxicillin',
  'Cetirizine',
  'Omeprazole',
  'Aspirin',
  'Loratadine',
];

export async function searchVerifiedMedicines({ q, category, limit = 12 }) {
  return api.searchMedicines({ q, category, limit });
}

export async function fetchVerifiedMedicineById(id) {
  return api.getMedicineDetail(id);
}
