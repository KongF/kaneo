import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["favorite"]["$post"]
>["param"];

export type SetKnowledgeBaseFavoriteRequest = Param & { favorite: boolean };

async function setKnowledgeBaseFavorite({
  baseId,
  favorite,
}: SetKnowledgeBaseFavoriteRequest) {
  const response = favorite
    ? await client.knowledge[":baseId"].favorite.$post({ param: { baseId } })
    : await client.knowledge[":baseId"].favorite.$delete({ param: { baseId } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default setKnowledgeBaseFavorite;
