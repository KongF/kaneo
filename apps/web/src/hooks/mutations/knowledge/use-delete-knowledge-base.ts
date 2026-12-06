import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteKnowledgeBase from "@/fetchers/knowledge/delete-knowledge-base";

function useDeleteKnowledgeBase() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteKnowledgeBase,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["knowledge-bases"] });
    },
  });
}

export default useDeleteKnowledgeBase;
