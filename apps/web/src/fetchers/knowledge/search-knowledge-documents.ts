import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function searchKnowledgeDocuments(
  workspaceId: string,
  q: string,
  baseId?: string,
) {
  const response = baseId
    ? await client.knowledge.search.$get({
        query: { workspaceId, q, baseId },
      })
    : await client.knowledge.search.$get({ query: { workspaceId, q } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default searchKnowledgeDocuments;
