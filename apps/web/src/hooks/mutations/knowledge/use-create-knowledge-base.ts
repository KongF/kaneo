import { useMutation, useQueryClient } from "@tanstack/react-query";
import createKnowledgeBase from "@/fetchers/knowledge/create-knowledge-base";

function useCreateKnowledgeBase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createKnowledgeBase,
    onSuccess: (base) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-bases", base.workspaceId],
      });
    },
  });
}

export default useCreateKnowledgeBase;
