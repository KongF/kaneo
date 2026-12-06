import { useMutation, useQueryClient } from "@tanstack/react-query";
import createKnowledgeFolder from "@/fetchers/knowledge/create-knowledge-folder";

function useCreateKnowledgeFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createKnowledgeFolder,
    onSuccess: (folder) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", folder.baseId],
      });
    },
  });
}

export default useCreateKnowledgeFolder;
