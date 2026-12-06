import {
  getMaxUploadBytes,
  getStorageDriver,
  getUploadKeyPrefix,
} from "./config";
import {
  copyLocalObject,
  createLocalUploadUrl,
  deleteLocalObject,
  getLocalPrivateObject,
  headLocalStorage,
  verifyLocalUploadedObject,
} from "./local";
import {
  applyKeyPrefix,
  assertKnowledgeAssetKeyMatchesContext as assertS3KnowledgeAssetKey,
  assertProjectBackgroundKeyMatchesContext as assertS3ProjectBackgroundKey,
  assertTaskImageKeyMatchesContext as assertS3TaskImageKey,
  buildKnowledgeAssetObjectKey,
  buildKnowledgeAssetObjectKeyPrefix,
  buildObjectKey,
  buildObjectKeyPrefix,
  buildProjectBackgroundObjectKey,
  buildProjectBackgroundObjectKeyPrefix,
  copyTaskAssetObject as copyS3TaskAssetObject,
  createKnowledgeAssetUploadUrl as createS3KnowledgeAssetUploadUrl,
  createProjectBackgroundUploadUrl as createS3ProjectBackgroundUploadUrl,
  createTaskImageUploadUrl as createS3TaskImageUploadUrl,
  deleteS3Object,
  getPrivateObject as getS3PrivateObject,
  headStorageBucket as headS3StorageBucket,
  InvalidUploadedAssetError,
  isImageContentType,
  isStorageConfigured as isS3StorageConfigured,
  type KnowledgeAssetUploadContext,
  verifyTaskAssetUpload as verifyS3TaskAssetUpload,
} from "./s3";

export { InvalidUploadedAssetError, isImageContentType };
export {
  InvalidLocalUploadError,
  saveLocalUpload,
  verifyLocalUploadToken,
} from "./local";
export { getStorageDriver, getMaxUploadBytes, getUploadDir } from "./config";

function maxUploadMegabytes() {
  return Math.floor(getMaxUploadBytes() / (1024 * 1024));
}

function validateContentTypeAndSize(contentType: string, size: number) {
  if (!contentType.trim()) {
    throw new Error("A valid content type is required.");
  }

  if (!Number.isSafeInteger(size) || size <= 0) {
    throw new Error("Upload size must be a positive safe integer.");
  }

  if (size > getMaxUploadBytes()) {
    throw new Error(
      `Upload exceeds the maximum upload size of ${maxUploadMegabytes()}MB.`,
    );
  }
}

export function validateTaskAssetUploadInput(
  contentType: string,
  size: number,
) {
  validateContentTypeAndSize(contentType, size);
}

export function validateKnowledgeAssetUploadInput(
  contentType: string,
  size: number,
) {
  validateContentTypeAndSize(contentType, size);
}

export function validateProjectBackgroundUploadInput(
  contentType: string,
  size: number,
) {
  validateContentTypeAndSize(contentType, size);
  if (!isImageContentType(contentType)) {
    throw new Error(
      `Unsupported content type "${contentType}". Upload a supported image.`,
    );
  }
}

function withKeyPrefix(key: string) {
  return applyKeyPrefix(getUploadKeyPrefix(), key);
}

function prefixedObjectPrefix(rawPrefix: string) {
  return `${withKeyPrefix(rawPrefix)}/`;
}

export function isStorageConfigured() {
  try {
    if (getStorageDriver() === "local") return true;
    return isS3StorageConfigured();
  } catch {
    return false;
  }
}

export async function headStorageBucket(abortSignal: AbortSignal) {
  if (getStorageDriver() === "local") {
    await headLocalStorage();
    return;
  }
  await headS3StorageBucket(abortSignal);
}

type TaskImageUploadInput = Parameters<typeof createS3TaskImageUploadUrl>[0];

export async function createTaskImageUploadUrl(input: TaskImageUploadInput) {
  validateTaskAssetUploadInput(input.contentType, input.size);

  if (getStorageDriver() === "s3") {
    return createS3TaskImageUploadUrl(input);
  }

  const key = withKeyPrefix(buildObjectKey(input));
  return {
    key,
    ...createLocalUploadUrl({
      key,
      contentType: input.contentType,
      size: input.size,
    }),
  };
}

type ProjectBackgroundUploadInput = Parameters<
  typeof createS3ProjectBackgroundUploadUrl
>[0];

export async function createProjectBackgroundUploadUrl(
  input: ProjectBackgroundUploadInput,
) {
  validateProjectBackgroundUploadInput(input.contentType, input.size);

  if (getStorageDriver() === "s3") {
    return createS3ProjectBackgroundUploadUrl(input);
  }

  const { rawKey, version } = buildProjectBackgroundObjectKey(input);
  const key = withKeyPrefix(rawKey);
  return {
    key,
    version,
    ...createLocalUploadUrl({
      key,
      contentType: input.contentType,
      size: input.size,
    }),
  };
}

type KnowledgeAssetUploadInput = Parameters<
  typeof createS3KnowledgeAssetUploadUrl
>[0];

export async function createKnowledgeAssetUploadUrl(
  input: KnowledgeAssetUploadInput,
) {
  validateKnowledgeAssetUploadInput(input.contentType, input.size);

  if (getStorageDriver() === "s3") {
    return createS3KnowledgeAssetUploadUrl(input);
  }

  const key = withKeyPrefix(buildKnowledgeAssetObjectKey(input));
  return {
    key,
    ...createLocalUploadUrl({
      key,
      contentType: input.contentType,
      size: input.size,
    }),
  };
}

export async function verifyTaskAssetUpload(
  key: string,
  expected: { size: number; contentType: string },
) {
  if (getStorageDriver() === "local") {
    return verifyLocalUploadedObject(key, expected);
  }
  return verifyS3TaskAssetUpload(key, expected);
}

export async function getPrivateObject(key: string) {
  if (getStorageDriver() === "local") {
    return getLocalPrivateObject(key);
  }
  return getS3PrivateObject(key);
}

export async function copyTaskAssetObject(
  input: Parameters<typeof copyS3TaskAssetObject>[0],
) {
  if (getStorageDriver() === "s3") {
    return copyS3TaskAssetObject(input);
  }

  const destinationKey = withKeyPrefix(buildObjectKey(input.destination));
  await copyLocalObject(input.sourceKey, destinationKey);
  return destinationKey;
}

export async function deleteStorageObject(key: string) {
  if (getStorageDriver() === "local") {
    await deleteLocalObject(key);
    return;
  }
  await deleteS3Object(key);
}

export function assertTaskImageKeyMatchesContext(
  key: string,
  context: Parameters<typeof assertS3TaskImageKey>[1],
) {
  if (getStorageDriver() === "s3") {
    return assertS3TaskImageKey(key, context);
  }

  const fullPrefix = prefixedObjectPrefix(buildObjectKeyPrefix(context));
  if (!key.startsWith(fullPrefix)) return false;

  const suffix = key.slice(fullPrefix.length);
  return /^[A-Za-z0-9._-]+$/.test(suffix) && !suffix.startsWith(".");
}

export function assertProjectBackgroundKeyMatchesContext(
  key: string,
  context: Parameters<typeof assertS3ProjectBackgroundKey>[1],
) {
  if (getStorageDriver() === "s3") {
    return assertS3ProjectBackgroundKey(key, context);
  }

  const fullPrefix = prefixedObjectPrefix(
    buildProjectBackgroundObjectKeyPrefix(context),
  );
  if (!key.startsWith(fullPrefix)) return false;
  if (!/^[A-Za-z0-9_-]+$/.test(context.version)) return false;

  return key.slice(fullPrefix.length) === `background-${context.version}`;
}

export function assertKnowledgeAssetKeyMatchesContext(
  key: string,
  context: Pick<KnowledgeAssetUploadContext, "workspaceId" | "documentId">,
) {
  if (getStorageDriver() === "s3") {
    return assertS3KnowledgeAssetKey(key, context);
  }

  const fullPrefix = prefixedObjectPrefix(
    buildKnowledgeAssetObjectKeyPrefix(context),
  );
  if (!key.startsWith(fullPrefix)) return false;

  const suffix = key.slice(fullPrefix.length);
  return /^[A-Za-z0-9._-]+$/.test(suffix) && !suffix.startsWith(".");
}

export type { KnowledgeAssetUploadContext };
