import { client } from "@kaneo/libs";
import { getApiUrl } from "@/fetchers/get-api-url";
import { HttpError } from "@/lib/http-error";
import { getImageAltText, type uploadTaskImage } from "@/lib/upload-task-image";
import { resolveStorageUploadUrl } from "@/lib/storage-upload-url";

type KnowledgeUploadResult = Awaited<ReturnType<typeof uploadTaskImage>>;

export async function uploadKnowledgeAsset(
  documentId: string,
  file: File,
): Promise<KnowledgeUploadResult> {
  const contentType = file.type || "application/octet-stream";

  const staged = await client.knowledge.asset.$post({
    json: {
      documentId,
      filename: file.name || "file",
      contentType,
      size: file.size,
    },
  });

  if (!staged.ok) {
    throw await HttpError.fromResponse(staged);
  }

  const upload = await staged.json();

  const put = await fetch(resolveStorageUploadUrl(upload.uploadUrl), {
    method: "PUT",
    headers: upload.headers,
    body: file,
  });

  if (!put.ok) {
    throw new Error("Failed to upload file to storage.");
  }

  const finalized = await client.knowledge.asset.finalize.$post({
    json: {
      documentId,
      key: upload.key,
      filename: file.name || "file",
      contentType,
      size: file.size,
    },
  });

  if (!finalized.ok) {
    throw await HttpError.fromResponse(finalized);
  }

  const asset = await finalized.json();

  return {
    url: getApiUrl(`/knowledge/asset/${asset.id}`),
    alt: getImageAltText(file.name || "file"),
    filename: file.name || "file",
    kind: asset.kind === "image" ? "image" : "attachment",
    mimeType: contentType,
    size: file.size,
  };
}
