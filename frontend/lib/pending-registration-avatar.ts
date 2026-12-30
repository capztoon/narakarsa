const DATABASE_NAME = "narakarsa-registration";
const STORE_NAME = "pending-avatars";
const SUPPORTED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface PendingAvatarRecord {
  email: string;
  image: Blob;
  contentType: string;
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("Penyimpanan foto sementara tidak tersedia di browser ini."));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME, { keyPath: "email" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Penyimpanan foto sementara gagal dibuka."));
    request.onblocked = () =>
      reject(new Error("Penyimpanan foto sementara sedang digunakan."));
  });
}

function runTransaction(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);
    operation(transaction.objectStore(STORE_NAME));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Penyimpanan foto sementara gagal."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Penyimpanan foto sementara dibatalkan."));
  });
}

function getPendingAvatar(
  database: IDBDatabase,
  email: string,
): Promise<PendingAvatarRecord | undefined> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction
      .objectStore(STORE_NAME)
      .get(email) as IDBRequest<PendingAvatarRecord | undefined>;
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Foto sementara tidak dapat dibaca."));
  });
}

async function removePendingAvatar(email: string): Promise<void> {
  const database = await openDatabase();
  try {
    await runTransaction(database, "readwrite", (store) => {
      store.delete(email);
    });
  } finally {
    database.close();
  }
}

export async function savePendingRegistrationAvatar(
  email: string,
  image: File,
): Promise<void> {
  if (!SUPPORTED_IMAGE_TYPES.has(image.type) || image.size > MAX_IMAGE_SIZE) {
    throw new Error("Foto harus berupa JPEG, PNG, atau WebP dan maksimal 5 MB.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const database = await openDatabase();
  try {
    await runTransaction(database, "readwrite", (store) => {
      store.put({
        email: normalizedEmail,
        image,
        contentType: image.type,
      } satisfies PendingAvatarRecord);
    });
  } finally {
    database.close();
  }
}

export async function uploadPendingRegistrationAvatar(
  email: string,
): Promise<string | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const database = await openDatabase();
  let pendingAvatar: PendingAvatarRecord | undefined;
  try {
    pendingAvatar = await getPendingAvatar(database, normalizedEmail);
  } finally {
    database.close();
  }
  if (!pendingAvatar) return null;

  let response: Response;
  try {
    response = await fetch("/api/storage/profile/avatar", {
      method: "PUT",
      headers: { "Content-Type": pendingAvatar.contentType },
      body: pendingAvatar.image,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Tidak dapat menghubungi server untuk mengunggah foto profil.");
    }
    throw error;
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("Respons server penyimpanan foto tidak dapat dibaca.");
  }

  if (!response.ok) {
    const message =
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : "Foto profil belum dapat diunggah.";
    throw new Error(message);
  }
  if (!body || typeof body !== "object" || !("url" in body) || typeof body.url !== "string") {
    throw new Error("Server tidak mengirim alamat foto profil yang valid.");
  }

  await removePendingAvatar(normalizedEmail);
  return body.url;
}
