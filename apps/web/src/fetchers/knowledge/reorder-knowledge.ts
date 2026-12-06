import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type ReorderKnowledgeRequest = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["reorder"]["$put"]
>["json"];

async function reorderKnowledge(baseId: string, body: ReorderKnowledgeRequest) {
  const response = await client.knowledge[":baseId"].reorder.$put({
    param: { baseId },
    json: body,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default reorderKnowledge;
