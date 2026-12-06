import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function listRecentKnowledgeDocuments(workspaceId: string) {
  const response = await client.knowledge.recent.$get({
    query: { workspaceId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default listRecentKnowledgeDocuments;
