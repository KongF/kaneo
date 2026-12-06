import { useQuery } from "@tanstack/react-query";
import listKnowledgeDocumentVersions from "@/fetchers/knowledge/list-knowledge-document-versions";

function useKnowledgeDocumentVersions(
  documentId: string | undefined,
  enabled = true,
) {
  return useQuery({
    enabled: Boolean(documentId) && enabled,
    queryKey: ["knowledge-document-versions", documentId],
    queryFn: () => listKnowledgeDocumentVersions(documentId as string),
  });
}

export default useKnowledgeDocumentVersions;
