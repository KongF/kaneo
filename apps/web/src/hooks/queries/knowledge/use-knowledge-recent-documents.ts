import { useQuery } from "@tanstack/react-query";
import listRecentKnowledgeDocuments from "@/fetchers/knowledge/list-recent-knowledge-documents";

function useKnowledgeRecentDocuments(workspaceId: string) {
  return useQuery({
    enabled: Boolean(workspaceId),
    queryKey: ["knowledge-recent", workspaceId],
    queryFn: () => listRecentKnowledgeDocuments(workspaceId),
  });
}

export default useKnowledgeRecentDocuments;
