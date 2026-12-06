import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"]["folder"][":folderId"]["$put"]
>["param"];
type Json = InferRequestType<
  (typeof client)["knowledge"]["folder"][":folderId"]["$put"]
>["json"];

export type UpdateKnowledgeFolderRequest = Param & Json;

async function updateKnowledgeFolder({
  folderId,
  ...json
}: UpdateKnowledgeFolderRequest) {
  const response = await client.knowledge.folder[":folderId"].$put({
    param: { folderId },
    json,
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default updateKnowledgeFolder;
