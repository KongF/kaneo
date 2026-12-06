import { useMutation, useQueryClient } from "@tanstack/react-query";
import recordKnowledgeDocumentView from "@/fetchers/knowledge/record-knowledge-document-view";

function useRecordKnowledgeDocumentView(workspaceId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (documentId: string) => recordKnowledgeDocumentView(documentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-recent", workspaceId],
      });
    },
  });
}

export default useRecordKnowledgeDocumentView;
