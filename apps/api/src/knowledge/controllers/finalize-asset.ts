import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../../database";
import {
  assertKnowledgeAssetKeyMatchesContext,
  InvalidUploadedAssetError,
  isImageContentType,
  verifyTaskAssetUpload,
} from "../../storage";

export default async function finalizeKnowledgeAsset(
  input: {
    workspaceId: string;
    documentId: string;
    filename: string;
    contentType: string;
    size: number;
    key: string;
  },
  userId: string,
) {
  const key = input.key.trim();
  if (
    !assertKnowledgeAssetKeyMatchesContext(key, {
      workspaceId: input.workspaceId,
      documentId: input.documentId,
    })
  ) {
    throw new HTTPException(400, { message: "Invalid upload key" });
  }

  let uploaded: Awaited<ReturnType<typeof verifyTaskAssetUpload>>;
  try {
    uploaded = await verifyTaskAssetUpload(key, input);
  } catch (error) {
    throw new HTTPException(
      error instanceof InvalidUploadedAssetError ? 400 : 503,
      {
        message:
          error instanceof Error ? error.message : "Unable to verify upload",
      },
    );
  }

  const [inserted] = await db
    .insert(schema.knowledgeAssetTable)
    .values({
      workspaceId: input.workspaceId,
      documentId: input.documentId,
      objectKey: key,
      filename: input.filename,
      mimeType: uploaded.contentType,
      size: uploaded.size,
      kind: isImageContentType(uploaded.contentType) ? "image" : "attachment",
      createdBy: userId,
    })
    .onConflictDoNothing({ target: schema.knowledgeAssetTable.objectKey })
    .returning({
      id: schema.knowledgeAssetTable.id,
      filename: schema.knowledgeAssetTable.filename,
      mimeType: schema.knowledgeAssetTable.mimeType,
      size: schema.knowledgeAssetTable.size,
      kind: schema.knowledgeAssetTable.kind,
    });

  if (inserted) return inserted;

  const [existing] = await db
    .select({
      id: schema.knowledgeAssetTable.id,
      filename: schema.knowledgeAssetTable.filename,
      mimeType: schema.knowledgeAssetTable.mimeType,
      size: schema.knowledgeAssetTable.size,
      kind: schema.knowledgeAssetTable.kind,
    })
    .from(schema.knowledgeAssetTable)
    .where(eq(schema.knowledgeAssetTable.objectKey, key))
    .limit(1);

  if (!existing) {
    throw new HTTPException(409, { message: "Upload is unavailable" });
  }
  return existing;
}
