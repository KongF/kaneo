import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function deleteKnowledgeBase(baseId: string) {
  const response = await client.knowledge[":baseId"].$delete({
    param: { baseId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default deleteKnowledgeBase;
