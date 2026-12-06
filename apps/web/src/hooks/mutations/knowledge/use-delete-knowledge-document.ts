import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteKnowledgeDocument from "@/fetchers/knowledge/delete-knowledge-document";

type DeleteDocumentVariables = { documentId: string; baseId: string };

function useDeleteKnowledgeDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ documentId }: DeleteDocumentVariables) =>
      deleteKnowledgeDocument(documentId),
    onSuccess: (_result, variables) => {
      queryClient.removeQueries({
        queryKey: ["knowledge-document", variables.documentId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", variables.baseId],
      });
      void queryClient.invalidateQueries({ queryKey: ["knowledge-search"] });
    },
  });
}

export default useDeleteKnowledgeDocument;
