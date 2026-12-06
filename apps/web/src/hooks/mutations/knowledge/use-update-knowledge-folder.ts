import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateKnowledgeFolder from "@/fetchers/knowledge/update-knowledge-folder";

function useUpdateKnowledgeFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateKnowledgeFolder,
    onSuccess: (folder) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", folder.baseId],
      });
    },
  });
}

export default useUpdateKnowledgeFolder;
