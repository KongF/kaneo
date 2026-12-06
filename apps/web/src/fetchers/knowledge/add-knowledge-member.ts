import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type AddKnowledgeMemberRequest = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["members"]["$post"]
>["json"];

async function addKnowledgeMember(
  baseId: string,
  body: AddKnowledgeMemberRequest,
) {
  const response = await client.knowledge[":baseId"].members.$post({
    param: { baseId },
    json: body,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default addKnowledgeMember;
