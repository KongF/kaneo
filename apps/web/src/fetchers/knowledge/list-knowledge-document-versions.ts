import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function listKnowledgeDocumentVersions(documentId: string) {
  const response = await client.knowledge.document[":documentId"].versions.$get(
    {
      param: { documentId },
    },
  );

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default listKnowledgeDocumentVersions;
