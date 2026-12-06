import { useQuery } from "@tanstack/react-query";
import listKnowledgeMembers from "@/fetchers/knowledge/list-knowledge-members";

function useKnowledgeMembers(baseId: string | undefined, enabled = true) {
  return useQuery({
    enabled: Boolean(baseId) && enabled,
    queryKey: ["knowledge-members", baseId],
    queryFn: () => listKnowledgeMembers(baseId as string),
  });
}

export default useKnowledgeMembers;
