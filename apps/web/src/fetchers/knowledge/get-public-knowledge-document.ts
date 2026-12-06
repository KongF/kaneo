import { getApiUrl } from "@/fetchers/get-api-url";
import { HttpError } from "@/lib/http-error";

async function getPublicKnowledgeDocument(token: string) {
  const response = await fetch(
    getApiUrl(`/knowledge-share/${encodeURIComponent(token)}`),
  );

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json() as Promise<{
    id: string;
    title: string;
    content: string;
    tags: string[];
    baseName: string;
    updatedAt: string;
  }>;
}

export default getPublicKnowledgeDocument;
