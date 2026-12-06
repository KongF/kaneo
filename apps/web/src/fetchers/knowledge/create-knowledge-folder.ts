import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["folder"]["$post"]
>["param"];
type Json = InferRequestType<
  (typeof client)["knowledge"][":baseId"]["folder"]["$post"]
>["json"];

export type CreateKnowledgeFolderRequest = Param & Json;

async function createKnowledgeFolder({
  baseId,
  ...json
}: CreateKnowledgeFolderRequest) {
  const response = await client.knowledge[":baseId"].folder.$post({
    param: { baseId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default createKnowledgeFolder;
