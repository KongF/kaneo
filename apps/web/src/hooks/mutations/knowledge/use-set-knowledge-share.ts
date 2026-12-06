import { useMutation, useQueryClient } from "@tanstack/react-query";
import setKnowledgeShare, {
  type SetKnowledgeShareInput,
} from "@/fetchers/knowledge/set-knowledge-share";

type ShareVariables = SetKnowledgeShareInput & {
  documentId: string;
  baseId: string;
};

function useSetKnowledgeShare() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ documentId, enabled, regenerate }: ShareVariables) =>
      setKnowledgeShare(documentId, { enabled, regenerate }),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-document", variables.documentId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", variables.baseId],
      });
    },
  });
}

export default useSetKnowledgeShare;
