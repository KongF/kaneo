import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

type Param = InferRequestType<
  (typeof client)["knowledge"]["document"][":documentId"]["versions"][":versionId"]["restore"]["$post"]
>["param"];

export type RestoreKnowledgeDocumentVersionRequest = Param;

async function restoreKnowledgeDocumentVersion({
  documentId,
  versionId,
}: RestoreKnowledgeDocumentVersionRequest) {
  const response = await client.knowledge.document[":documentId"].versions[
    ":versionId"
  ].restore.$post({ param: { documentId, versionId } });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default restoreKnowledgeDocumentVersion;
