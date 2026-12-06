import { useMutation, useQueryClient } from "@tanstack/react-query";
import addKnowledgeMember, {
  type AddKnowledgeMemberRequest,
} from "@/fetchers/knowledge/add-knowledge-member";

type AddKnowledgeMemberVariables = {
  baseId: string;
  workspaceId: string;
  body: AddKnowledgeMemberRequest;
};

function useAddKnowledgeMember() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ baseId, body }: AddKnowledgeMemberVariables) =>
      addKnowledgeMember(baseId, body),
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

export default useAddKnowledgeMember;
