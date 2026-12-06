import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type UpdateKnowledgeMemberRequest = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["members"][":userId"]["$put"]
>["json"];

async function updateKnowledgeMember(
  baseId: string,
  userId: string,
  body: UpdateKnowledgeMemberRequest,
) {
  const response = await client.knowledge[":baseId"].members[":userId"].$put({
    param: { baseId, userId },
    json: body,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default updateKnowledgeMember;
