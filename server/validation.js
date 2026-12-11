export function field(value, min, max) {
  return typeof value === 'string' && value.trim().length >= min && value.trim().length <= max
    ? value.trim() : null;
}

export function demoEmail(value) {
  const email = field(value, 3, 100)?.toLowerCase();
  return /^[a-z0-9][a-z0-9._+-]*@campus\.example$/.test(email ?? '') ? email : null;
}

export function validPassword(value) {
  return typeof value === 'string' && value.length >= 12 && Buffer.byteLength(value) <= 72;
}

export function validDay(day, today = new Date().toISOString().slice(0, 10)) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day < today) return false;
  const date = new Date(day + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}
