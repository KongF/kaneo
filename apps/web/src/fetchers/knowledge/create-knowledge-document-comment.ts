import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"]["document"][":documentId"]["comments"]["$post"]
>["param"];
type Json = InferRequestType<
  (typeof client)["knowledge"]["document"][":documentId"]["comments"]["$post"]
>["json"];

export type CreateKnowledgeDocumentCommentRequest = Param & Json;

async function createKnowledgeDocumentComment({
  documentId,
  content,
}: CreateKnowledgeDocumentCommentRequest) {
  const response = await client.knowledge.document[
    ":documentId"
  ].comments.$post({
    param: { documentId },
    json: { content },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default createKnowledgeDocumentComment;
