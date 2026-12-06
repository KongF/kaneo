import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type UpdateKnowledgeBaseRequest = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["$put"]
>["json"];

async function updateKnowledgeBase(
  baseId: string,
  body: UpdateKnowledgeBaseRequest,
) {
  const response = await client.knowledge[":baseId"].$put({
    param: { baseId },
    json: body,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default updateKnowledgeBase;
