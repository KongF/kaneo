import { useMutation, useQueryClient } from "@tanstack/react-query";
import removeKnowledgeMember from "@/fetchers/knowledge/remove-knowledge-member";

type RemoveKnowledgeMemberVariables = {
  baseId: string;
  workspaceId: string;
  userId: string;
};

function useRemoveKnowledgeMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ baseId, userId }: RemoveKnowledgeMemberVariables) =>
      removeKnowledgeMember(baseId, userId),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-members", variables.baseId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-base", variables.baseId],
      });
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-bases", variables.workspaceId],
      });
    },
  });
}

export default useRemoveKnowledgeMember;
