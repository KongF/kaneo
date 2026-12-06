import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteKnowledgeFolder from "@/fetchers/knowledge/delete-knowledge-folder";

type DeleteFolderVariables = { folderId: string; baseId: string };

function useDeleteKnowledgeFolder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ folderId }: DeleteFolderVariables) =>
      deleteKnowledgeFolder(folderId),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", variables.baseId],
      });
    },
  });
}

export default useDeleteKnowledgeFolder;
