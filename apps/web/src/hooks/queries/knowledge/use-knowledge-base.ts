import { useQuery } from "@tanstack/react-query";
import getKnowledgeBase from "@/fetchers/knowledge/get-knowledge-base";

function useKnowledgeBase(baseId: string | undefined) {
  return useQuery({
    enabled: Boolean(baseId),
    queryKey: ["knowledge-base", baseId],
    queryFn: () => getKnowledgeBase(baseId as string),
  });
}

export default useKnowledgeBase;
