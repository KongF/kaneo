import { useMutation, useQueryClient } from "@tanstack/react-query";
import restoreKnowledgeDocumentVersion from "@/fetchers/knowledge/restore-knowledge-document-version";

function useRestoreKnowledgeDocumentVersion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: restoreKnowledgeDocumentVersion,
    onSuccess: (document) => {
      queryClient.setQueryData(
        ["knowledge-document", document.id],
        (current: Record<string, unknown> | undefined) =>
          current ? { ...current, ...document } : document,
      );
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-document-versions", document.id],
      });
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", document.baseId],
      });
      void queryClient.invalidateQueries({ queryKey: ["knowledge-recent"] });
    },
  });
}

export default useRestoreKnowledgeDocumentVersion;
