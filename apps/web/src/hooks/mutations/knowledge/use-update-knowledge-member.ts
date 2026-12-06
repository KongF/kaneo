import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateKnowledgeMember, {
  type UpdateKnowledgeMemberRequest,
} from "@/fetchers/knowledge/update-knowledge-member";

type UpdateKnowledgeMemberVariables = {
  baseId: string;
  workspaceId: string;
  userId: string;
  body: UpdateKnowledgeMemberRequest;
};

function useUpdateKnowledgeMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ baseId, userId, body }: UpdateKnowledgeMemberVariables) =>
      updateKnowledgeMember(baseId, userId, body),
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

export default useUpdateKnowledgeMember;
