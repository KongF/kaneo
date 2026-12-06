import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteKnowledgeDocumentComment from "@/fetchers/knowledge/delete-knowledge-document-comment";

function useDeleteKnowledgeDocumentComment(documentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) =>
      deleteKnowledgeDocumentComment({ documentId, commentId }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-document-comments", documentId],
      });
    },
  });
}

export default useDeleteKnowledgeDocumentComment;
