import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function deleteKnowledgeFolder(folderId: string) {
  const response = await client.knowledge.folder[":folderId"].$delete({
    param: { folderId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default deleteKnowledgeFolder;
