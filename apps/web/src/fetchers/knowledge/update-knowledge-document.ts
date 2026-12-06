import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"]["document"][":documentId"]["$put"]
>["param"];
type Json = InferRequestType<
  (typeof client)["knowledge"]["document"][":documentId"]["$put"]
>["json"];

export type UpdateKnowledgeDocumentRequest = Param & Json;

async function updateKnowledgeDocument({
  documentId,
  ...json
}: UpdateKnowledgeDocumentRequest) {
  const response = await client.knowledge.document[":documentId"].$put({
    param: { documentId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default updateKnowledgeDocument;
