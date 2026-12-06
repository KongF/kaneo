import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function removeKnowledgeMember(baseId: string, userId: string) {
  const response = await client.knowledge[":baseId"].members[":userId"].$delete(
    {
      param: { baseId, userId },
    },
  );

  if (!response.ok) {
    throw await HttpError.fromResponse(response);
  }

  return response.json();
}

export default removeKnowledgeMember;
