import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function listKnowledgeBases(workspaceId: string) {
  const response = await client.knowledge.workspace[":workspaceId"].$get({
    param: { workspaceId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default listKnowledgeBases;
