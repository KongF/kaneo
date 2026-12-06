import { useQuery } from "@tanstack/react-query";
import getKnowledgeDocument from "@/fetchers/knowledge/get-knowledge-document";

function useKnowledgeDocument(documentId: string | undefined) {
  return useQuery({
    enabled: Boolean(documentId),
    queryKey: ["knowledge-document", documentId],
    queryFn: () => getKnowledgeDocument(documentId as string),
  });
}

export default useKnowledgeDocument;
