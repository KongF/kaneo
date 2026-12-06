import { getApiUrl } from "@/fetchers/get-api-url";

/**
 * S3 presigned URLs are absolute. Local storage returns an API-relative path
 * that must be resolved against the configured API base.
 */
export function resolveStorageUploadUrl(uploadUrl: string) {
  return uploadUrl.startsWith("/") ? getApiUrl(uploadUrl) : uploadUrl;
}
