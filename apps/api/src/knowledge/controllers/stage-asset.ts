import { HTTPException } from "hono/http-exception";
import {
  createKnowledgeAssetUploadUrl,
  isStorageConfigured,
  validateKnowledgeAssetUploadInput,
} from "../../storage";

export default async function stageKnowledgeAsset(input: {
  workspaceId: string;
  documentId: string;
  filename: string;
  contentType: string;
  size: number;
}) {
  if (!isStorageConfigured()) {
    throw new HTTPException(503, {
      message: "File uploads are not configured",
    });
  }

  try {
    validateKnowledgeAssetUploadInput(input.contentType, input.size);
  } catch (error) {
    throw new HTTPException(400, {
      message: error instanceof Error ? error.message : "Invalid upload",
    });
  }

  try {
    return await createKnowledgeAssetUploadUrl(input);
  } catch {
    throw new HTTPException(503, {
      message: "File uploads are not configured",
    });
  }
}
