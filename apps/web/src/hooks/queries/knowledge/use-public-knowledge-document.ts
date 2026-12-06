import { useQuery } from "@tanstack/react-query";
import getPublicKnowledgeDocument from "@/fetchers/knowledge/get-public-knowledge-document";

function usePublicKnowledgeDocument(token: string) {
  return useQuery({
    queryKey: ["public-knowledge-document", token],
    queryFn: () => getPublicKnowledgeDocument(token),
    retry: false,
  });
}

export default usePublicKnowledgeDocument;
