import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function deleteKnowledgeDocument(documentId: string) {
  const response = await client.knowledge.document[":documentId"].$delete({
    param: { documentId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default deleteKnowledgeDocument;
