import { useQuery } from "@tanstack/react-query";
import listKnowledgeDocumentComments from "@/fetchers/knowledge/list-knowledge-document-comments";

function useKnowledgeDocumentComments(documentId: string | undefined) {
  return useQuery({
    enabled: Boolean(documentId),
    queryKey: ["knowledge-document-comments", documentId],
    queryFn: () => listKnowledgeDocumentComments(documentId as string),
  });
}

export default useKnowledgeDocumentComments;
