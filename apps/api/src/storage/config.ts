const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const DEFAULT_UPLOAD_URL_TTL_SECONDS = 300;
const DEFAULT_UPLOAD_DIR = "data/uploads";

export type StorageDriver = "local" | "s3";

function positiveInt(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value?.trim() || "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

/**
 * `STORAGE_DRIVER=local` stores uploads on the API's filesystem. The default
 * stays S3 so existing installations keep their object storage.
 */
export function getStorageDriver(): StorageDriver {
  const raw = process.env.STORAGE_DRIVER?.trim().toLowerCase();
  if (!raw) return "s3";
  if (raw === "local" || raw === "s3") return raw;
  throw new Error("STORAGE_DRIVER must be 'local' or 's3'.");
}

export function getMaxUploadBytes() {
  return positiveInt(
    process.env.UPLOAD_MAX_BYTES ?? process.env.S3_MAX_IMAGE_UPLOAD_BYTES,
    DEFAULT_MAX_UPLOAD_BYTES,
  );
}

export function getUploadUrlTtlSeconds() {
  return positiveInt(
    process.env.UPLOAD_URL_TTL_SECONDS ?? process.env.S3_PRESIGN_TTL_SECONDS,
    DEFAULT_UPLOAD_URL_TTL_SECONDS,
  );
}

/** Optional folder inside both the bucket and the local upload directory. */
export function getUploadKeyPrefix() {
  return (
    process.env.UPLOAD_KEY_PREFIX?.trim() ||
    process.env.S3_KEY_PREFIX?.trim() ||
    ""
  );
}

export function getUploadDir() {
  return process.env.UPLOAD_DIR?.trim() || DEFAULT_UPLOAD_DIR;
}
