/** Mã chứng từ dạng PREFIX-YYYYMMDD-XXXXXX (XXXXXX ngẫu nhiên base36, đủ để không trùng trong ngày). */
export function generateDocumentNumber(prefix: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10).replaceAll('-', '');
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase().padEnd(6, '0');
  return [prefix, day, suffix].join('-');
}
