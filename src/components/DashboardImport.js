const PENDING_KEY = "fintrack-pending-import";

/** Persist parse result for the /upload review screen (survives navigation). */
export function stashPendingImport(payload) {
  const slim = {
    batchId: payload.batchId,
    fileName: payload.fileName,
    source: payload.source,
    notes: payload.notes,
    rows: payload.rows,
    headers: payload.headers,
    mapping: payload.mapping,
    rawData: payload.rawData,
  };
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(slim));
  } catch {
    delete slim.rawData;
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(slim));
  }
}

/** Read without clearing — React Strict Mode remounts would otherwise lose data. */
export function peekPendingImport() {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearPendingImport() {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    /* ignore */
  }
}
