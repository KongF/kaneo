import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateKnowledgeBase, {
  type UpdateKnowledgeBaseRequest,
} from "@/fetchers/knowledge/update-knowledge-base";

type UpdateKnowledgeBaseVariables = {
  baseId: string;
  workspaceId: string;
  body: UpdateKnowledgeBaseRequest;
};

function useUpdateKnowledgeBase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ baseId, body }: UpdateKnowledgeBaseVariables) =>
      updateKnowledgeBase(baseId, body),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", variables.baseId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-bases", variables.workspaceId],
      });
    },
  });
}

export default useUpdateKnowledgeBase;
