import { useMutation, useQueryClient } from "@tanstack/react-query";
import reorderKnowledge, {
  type ReorderKnowledgeRequest,
} from "@/fetchers/knowledge/reorder-knowledge";

type ReorderKnowledgeVariables = {
  baseId: string;
  body: ReorderKnowledgeRequest;
};

function useReorderKnowledge() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ baseId, body }: ReorderKnowledgeVariables) =>
      reorderKnowledge(baseId, body),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", variables.baseId],
      });
    },
  });
}

export default useReorderKnowledge;
