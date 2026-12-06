import { useQuery } from "@tanstack/react-query";
import listKnowledgeBases from "@/fetchers/knowledge/list-knowledge-bases";

function useKnowledgeBases(workspaceId: string) {
  return useQuery({
    enabled: Boolean(workspaceId),
    queryKey: ["knowledge-bases", workspaceId],
    queryFn: () => listKnowledgeBases(workspaceId),
  });
}

export default useKnowledgeBases;
