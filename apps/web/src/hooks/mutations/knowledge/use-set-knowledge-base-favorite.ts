import { useMutation, useQueryClient } from "@tanstack/react-query";
import setKnowledgeBaseFavorite from "@/fetchers/knowledge/set-knowledge-base-favorite";

type SetKnowledgeBaseFavoriteInput = {
  workspaceId: string;
  baseId: string;
  favorite: boolean;
};

function useSetKnowledgeBaseFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ baseId, favorite }: SetKnowledgeBaseFavoriteInput) =>
      setKnowledgeBaseFavorite({ baseId, favorite }),
    onSuccess: (_, variables) => {
      queryClient.setQueryData(
        ["knowledge-base", variables.baseId],
        (current: Record<string, unknown> | undefined) =>
          current
            ? {
                ...current,
                base: {
                  ...(current.base as Record<string, unknown>),
                  favorite: variables.favorite,
                },
              }
            : current,
      );
      void queryClient.invalidateQueries({
        queryKey: ["knowledge-bases", variables.workspaceId],
      });
    },
  });
}

export default useSetKnowledgeBaseFavorite;
