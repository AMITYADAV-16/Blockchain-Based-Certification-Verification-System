export interface CertificateMedia {
  certificateHash: string;
  photoDataUrl?: string;
  documentDataUrl?: string;
  documentName?: string;
}

const DB_NAME = 'certchain_media_db';
const STORE_NAME = 'certificate_media';
const DB_VERSION = 1;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'certificateHash' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveCertificateMedia(media: CertificateMedia): Promise<void> {
  const key = media.certificateHash.toLowerCase();
  if (!key) return;
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ ...media, certificateHash: key });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (err) {
    console.error('Failed to save certificate media in IndexedDB:', err);
  }
}

export async function getCertificateMedia(
  certificateHash: string
): Promise<CertificateMedia | null> {
  const key = certificateHash.trim().toLowerCase();
  if (!key) return null;
  try {
    const db = await openMediaDb();
    const result = await new Promise<CertificateMedia | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as CertificateMedia) || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch (err) {
    console.error('Failed to read certificate media from IndexedDB:', err);
    return null;
  }
}

/**
 * Converts a base64 data URL (such as data:application/pdf;base64,...) into a
 * browser Blob URL so PDFs render reliably inside <iframe> previews.
 */
export function dataUrlToBlobUrl(dataUrl: string): string {
  if (!dataUrl.startsWith('data:')) return dataUrl;
  const [header, base64] = dataUrl.split(',');
  if (!base64) return dataUrl;
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mime });
  return URL.createObjectURL(blob);
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
