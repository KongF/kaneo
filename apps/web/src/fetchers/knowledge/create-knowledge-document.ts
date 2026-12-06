import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["document"]["$post"]
>["param"];
type Json = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["document"]["$post"]
>["json"];

export type CreateKnowledgeDocumentRequest = Param & Json;

async function createKnowledgeDocument({
  baseId,
  ...json
}: CreateKnowledgeDocumentRequest) {
  const response = await client.knowledge[":baseId"].document.$post({
    param: { baseId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default createKnowledgeDocument;
