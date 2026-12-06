import { useMutation, useQueryClient } from "@tanstack/react-query";
import createKnowledgeDocument from "@/fetchers/knowledge/create-knowledge-document";

function useCreateKnowledgeDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createKnowledgeDocument,
    onSuccess: (document) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", document.baseId],
      });
    },
  });
}

export default useCreateKnowledgeDocument;
