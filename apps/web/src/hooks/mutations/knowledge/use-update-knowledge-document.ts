import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateKnowledgeDocument from "@/fetchers/knowledge/update-knowledge-document";

function useUpdateKnowledgeDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateKnowledgeDocument,
    onSuccess: (document, variables) => {
      // Keep fields that only the detail endpoint returns, such as creator
      // names, while applying the saved document fields immediately.
      queryClient.setQueryData(
        ["knowledge-document", variables.documentId],
        (current: Record<string, unknown> | undefined) =>
          current ? { ...current, ...document } : document,
      );
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", document.baseId],
      });
      void queryClient.invalidateQueries({ queryKey: ["knowledge-search"] });
    },
  });
}

export default useUpdateKnowledgeDocument;
