export interface ParsedByteRange {
  start: number;
  end: number;
  partial: boolean;
}

/**
 * Parses an HTTP Range header (`bytes=start-end`, `bytes=start-`, or `bytes=-suffix`)
 * against `totalSize`. Returns `null` when the requested range is invalid/unsatisfiable.
 */
export function parseByteRange(
  rangeHeader: string | null | undefined,
  totalSize: number
): ParsedByteRange | null {
  if (totalSize <= 0) return null;

  if (!rangeHeader || !rangeHeader.trim()) {
    return { start: 0, end: totalSize - 1, partial: false };
  }

  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;

  const [, rawStart, rawEnd] = match;
  if (rawStart === '' && rawEnd === '') return null;

  if (rawStart === '') {
    const suffixLength = Number.parseInt(rawEnd, 10);
    if (!Number.isFinite(suffixLength) || suffixLength <= 0) return null;
    const start = Math.max(0, totalSize - suffixLength);
    return { start, end: totalSize - 1, partial: true };
  }

  const start = Number.parseInt(rawStart, 10);
  if (!Number.isFinite(start) || start < 0 || start >= totalSize) return null;

  if (rawEnd === '') {
    return { start, end: totalSize - 1, partial: true };
  }

  const end = Math.min(totalSize - 1, Number.parseInt(rawEnd, 10));
  if (!Number.isFinite(end) || end < start) return null;

  return { start, end, partial: true };
}
