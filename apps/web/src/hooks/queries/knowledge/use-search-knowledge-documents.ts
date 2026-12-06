import { useQuery } from "@tanstack/react-query";
import searchKnowledgeDocuments from "@/fetchers/knowledge/search-knowledge-documents";

function useSearchKnowledgeDocuments(
  workspaceId: string,
  q: string,
  baseId?: string,
) {
  const term = q.trim();

  return useQuery({
    enabled: Boolean(workspaceId) && term.length >= 2,
    queryKey: ["knowledge-search", workspaceId, baseId ?? "all", term],
    queryFn: () => searchKnowledgeDocuments(workspaceId, term, baseId),
    staleTime: 15 * 1000,
  });
}

export default useSearchKnowledgeDocuments;
