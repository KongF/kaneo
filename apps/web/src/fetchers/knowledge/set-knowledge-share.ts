import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

export type SetKnowledgeShareInput = {
  enabled?: boolean;
  regenerate?: boolean;
};

async function setKnowledgeShare(
  documentId: string,
  input: SetKnowledgeShareInput,
) {
  const response = await client.knowledge.document[":documentId"].share.$post({
    param: { documentId },
    json: input,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default setKnowledgeShare;
