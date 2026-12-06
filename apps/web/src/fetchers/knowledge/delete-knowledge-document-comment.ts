import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"]["document"][":documentId"]["comments"][":commentId"]["$delete"]
>["param"];

export type DeleteKnowledgeDocumentCommentRequest = Param;

async function deleteKnowledgeDocumentComment({
  documentId,
  commentId,
}: DeleteKnowledgeDocumentCommentRequest) {
  const response = await client.knowledge.document[":documentId"].comments[
    ":commentId"
  ].$delete({ param: { documentId, commentId } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default deleteKnowledgeDocumentComment;
