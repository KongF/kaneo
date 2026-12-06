import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function listKnowledgeDocumentComments(documentId: string) {
  const response = await client.knowledge.document[":documentId"].comments.$get(
    {
      param: { documentId },
    },
  );

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default listKnowledgeDocumentComments;
