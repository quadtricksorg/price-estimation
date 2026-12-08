import { COMPANY_CONFIG } from '../config/company.config';

const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O/1/I confusion

function randomChars(length: number): string {
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  let out = '';
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

/** Generic unique id for local records. */
export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${randomChars(10)}`;
}

/** Customer-facing estimate id, e.g. EST-8F3K2Q. */
export function createEstimateId(): string {
  return `${COMPANY_CONFIG.quotation.estimatePrefix}-${randomChars(6)}`;
}
