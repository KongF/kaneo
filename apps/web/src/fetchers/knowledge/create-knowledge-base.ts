import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type CreateKnowledgeBaseRequest = InferRequestType<
  (typeof client)["knowledge"]["$post"]
>["json"];

async function createKnowledgeBase(body: CreateKnowledgeBaseRequest) {
  const response = await client.knowledge.$post({ json: body });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default createKnowledgeBase;
