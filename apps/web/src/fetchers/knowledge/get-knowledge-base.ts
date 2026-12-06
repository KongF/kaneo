import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function getKnowledgeBase(baseId: string) {
  const response = await client.knowledge[":baseId"].$get({
    param: { baseId },
  });

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default getKnowledgeBase;
