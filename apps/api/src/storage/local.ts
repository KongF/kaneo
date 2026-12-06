import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import {
  access,
  copyFile,
  mkdir,
  readFile,
  rename,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import { constants, createReadStream, createWriteStream } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { resolveAuthSecret } from "../utils/auth-secret";
import {
  getMaxUploadBytes,
  getUploadDir,
  getUploadUrlTtlSeconds,
} from "./config";
import { InvalidUploadedAssetError } from "./s3";

type LocalUploadPayload = {
  key: string;
  contentType: string;
  size: number;
  exp: number;
};

type UploadMetadata = {
  contentType: string;
  size: number;
};

export class InvalidLocalUploadError extends Error {}

function metadataPath(filePath: string) {
  return `${filePath}.meta.json`;
}

function resolveObjectPath(key: string) {
  const root = resolve(getUploadDir());
  const filePath = resolve(root, key);

  if (filePath !== root && !filePath.startsWith(`${root}${sep}`)) {
    throw new InvalidLocalUploadError("Invalid upload key.");
  }

  return filePath;
}

function sign(value: string) {
  return createHmac("sha256", resolveAuthSecret())
    .update(value)
    .digest("base64url");
}

function isPayload(value: unknown): value is LocalUploadPayload {
  if (!value || typeof value !== "object") return false;
  const payload = value as Partial<LocalUploadPayload>;

  return (
    typeof payload.key === "string" &&
    payload.key.length > 0 &&
    typeof payload.contentType === "string" &&
    payload.contentType.length > 0 &&
    typeof payload.size === "number" &&
    Number.isSafeInteger(payload.size) &&
    payload.size > 0 &&
    typeof payload.exp === "number" &&
    Number.isFinite(payload.exp)
  );
}

/**
 * Local uploads keep the same "signed URL" shape as S3 presigned PUTs, but the
 * signature is an HMAC we verify on the API. The URL is a bearer capability:
 * it needs no session so the browser can upload cross-origin in development.
 */
export function createLocalUploadUrl(input: {
  key: string;
  contentType: string;
  size: number;
}) {
  const payload: LocalUploadPayload = {
    key: input.key,
    contentType: input.contentType,
    size: input.size,
    exp: Date.now() + getUploadUrlTtlSeconds() * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const token = `${encoded}.${sign(encoded)}`;

  return {
    uploadUrl: `/storage/local-upload?token=${encodeURIComponent(token)}`,
    headers: { "Content-Type": input.contentType },
  };
}

export function verifyLocalUploadToken(token: string): LocalUploadPayload {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    throw new InvalidLocalUploadError("Invalid upload token.");
  }

  const expected = Buffer.from(sign(encoded));
  const received = Buffer.from(signature);
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    throw new InvalidLocalUploadError("Invalid upload token.");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    throw new InvalidLocalUploadError("Invalid upload token.");
  }

  if (!isPayload(payload) || payload.exp < Date.now()) {
    throw new InvalidLocalUploadError("Upload token expired or invalid.");
  }

  return payload;
}

export async function saveLocalUpload(
  payload: LocalUploadPayload,
  body: ReadableStream<Uint8Array>,
) {
  const filePath = resolveObjectPath(payload.key);
  const tempPath = `${filePath}.${randomUUID()}.upload`;
  const maxBytes = getMaxUploadBytes();

  if (payload.size > maxBytes) {
    throw new InvalidLocalUploadError(
      "Upload exceeds the maximum upload size.",
    );
  }

  await mkdir(dirname(filePath), { recursive: true });

  let written = 0;
  const limiter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      written += chunk.length;
      if (written > payload.size || written > maxBytes) {
        callback(new InvalidLocalUploadError("Upload size does not match."));
        return;
      }
      callback(null, chunk);
    },
  });

  try {
    await pipeline(
      Readable.fromWeb(
        body as unknown as import("node:stream/web").ReadableStream<Uint8Array>,
      ),
      limiter,
      createWriteStream(tempPath),
    );

    if (written !== payload.size) {
      throw new InvalidLocalUploadError("Upload size does not match.");
    }

    await rename(tempPath, filePath);
  } catch (error) {
    await unlink(tempPath).catch(() => undefined);
    throw error;
  }

  const metadata: UploadMetadata = {
    contentType: payload.contentType,
    size: written,
  };
  await writeFile(metadataPath(filePath), JSON.stringify(metadata), "utf8");
}

async function readMetadata(filePath: string): Promise<UploadMetadata | null> {
  try {
    const raw = await readFile(metadataPath(filePath), "utf8");
    const parsed = JSON.parse(raw) as Partial<UploadMetadata>;
    if (
      typeof parsed.contentType === "string" &&
      typeof parsed.size === "number"
    ) {
      return { contentType: parsed.contentType, size: parsed.size };
    }
  } catch {
    // Missing metadata falls back to the declared values where possible.
  }
  return null;
}

export async function verifyLocalUploadedObject(
  key: string,
  expected: { size: number; contentType: string },
) {
  const filePath = resolveObjectPath(key);
  let fileStats: Awaited<ReturnType<typeof stat>>;

  try {
    fileStats = await stat(filePath);
  } catch {
    throw new InvalidUploadedAssetError("Uploaded object was not found.");
  }

  if (!fileStats.isFile()) {
    throw new InvalidUploadedAssetError("Uploaded object was not found.");
  }

  if (fileStats.size > getMaxUploadBytes()) {
    await deleteLocalObject(key);
    throw new InvalidUploadedAssetError(
      "Uploaded object exceeds the maximum upload size.",
    );
  }

  const metadata = await readMetadata(filePath);
  if (
    !Number.isSafeInteger(fileStats.size) ||
    !fileStats.size ||
    fileStats.size !== expected.size ||
    !metadata?.contentType ||
    metadata.contentType.toLowerCase() !== expected.contentType.toLowerCase()
  ) {
    throw new InvalidUploadedAssetError(
      "Uploaded object does not match the declared size and content type.",
    );
  }

  return { size: fileStats.size, contentType: metadata.contentType };
}

export async function getLocalPrivateObject(key: string) {
  const filePath = resolveObjectPath(key);
  const fileStats = await stat(filePath);
  const metadata = await readMetadata(filePath);

  return {
    body: Readable.toWeb(createReadStream(filePath)),
    contentType: metadata?.contentType,
    contentLength: fileStats.size,
    etag: `"${fileStats.size.toString(16)}-${Math.floor(fileStats.mtimeMs).toString(16)}"`,
    lastModified: fileStats.mtime,
  };
}

export async function copyLocalObject(
  sourceKey: string,
  destinationKey: string,
) {
  const sourcePath = resolveObjectPath(sourceKey);
  const destinationPath = resolveObjectPath(destinationKey);

  await mkdir(dirname(destinationPath), { recursive: true });
  await copyFile(sourcePath, destinationPath);

  const metadata = await readMetadata(sourcePath);
  const destinationStats = await stat(destinationPath);
  await writeFile(
    metadataPath(destinationPath),
    JSON.stringify(
      metadata ?? {
        contentType: "application/octet-stream",
        size: destinationStats.size,
      },
    ),
    "utf8",
  );
}

export async function deleteLocalObject(key: string) {
  const filePath = resolveObjectPath(key);
  await unlink(filePath).catch(() => undefined);
  await unlink(metadataPath(filePath)).catch(() => undefined);
}

/** Check that the upload directory exists and is writable. */
export async function headLocalStorage() {
  const directory = resolve(getUploadDir());
  await mkdir(directory, { recursive: true });
  await access(directory, constants.W_OK);
}
