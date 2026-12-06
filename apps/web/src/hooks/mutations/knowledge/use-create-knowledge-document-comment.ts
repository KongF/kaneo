import { useMutation, useQueryClient } from "@tanstack/react-query";
import createKnowledgeDocumentComment from "@/fetchers/knowledge/create-knowledge-document-comment";

function useCreateKnowledgeDocumentComment(documentId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: string) =>
      createKnowledgeDocumentComment({ documentId, content }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-document-comments", documentId],
      });
    },
  });
}

export default useCreateKnowledgeDocumentComment;
