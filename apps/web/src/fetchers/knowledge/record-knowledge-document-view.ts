import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function recordKnowledgeDocumentView(documentId: string) {
  const response = await client.knowledge.document[":documentId"].view.$post({
    param: { documentId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default recordKnowledgeDocumentView;
