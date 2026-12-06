import { MessageSquare, Trash2 } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import CommentEditor from "@/components/activity/comment-editor";
import MarkdownPreview from "@/components/knowledge/markdown-preview";
import useAuth from "@/components/providers/auth-provider/hooks/use-auth";
import { Button } from "@/components/ui/button";
import useCreateKnowledgeDocumentComment from "@/hooks/mutations/knowledge/use-create-knowledge-document-comment";
import useDeleteKnowledgeDocumentComment from "@/hooks/mutations/knowledge/use-delete-knowledge-document-comment";
import useKnowledgeDocumentComments from "@/hooks/queries/knowledge/use-knowledge-document-comments";
import { uploadKnowledgeAsset } from "@/lib/upload-knowledge-asset";
import { toast } from "@/lib/toast";

type KnowledgeDocumentCommentsProps = {
  documentId: string;
  canComment: boolean;
  canModerate: boolean;
};

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function KnowledgeDocumentComments({
  documentId,
  canComment,
  canModerate,
}: KnowledgeDocumentCommentsProps) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: comments = [], isLoading } =
    useKnowledgeDocumentComments(documentId);
  const createComment = useCreateKnowledgeDocumentComment(documentId);
  const deleteComment = useDeleteKnowledgeDocumentComment(documentId);
  const [draft, setDraft] = useState("");

  const handleSubmit = () => {
    const content = draft.trim();
    if (!content || createComment.isPending) return;
    createComment.mutate(content, {
      onSuccess: () => setDraft(""),
      onError: (error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : t("knowledge:errors.createCommentFailed"),
        );
      },
    });
  };

  const handleDelete = (commentId: string) => {
    if (!window.confirm(t("knowledge:comments.deleteConfirm"))) return;
    deleteComment.mutate(commentId, {
      onSuccess: () => toast.success(t("knowledge:comments.deleted")),
      onError: (error) => {
        toast.error(
          error instanceof Error
            ? error.message
            : t("knowledge:errors.deleteCommentFailed"),
        );
      },
    });
  };

  return (
    <section className="mt-8 border-border border-t pt-5">
      <h2 className="flex items-center gap-1.5 font-medium text-sm">
        <MessageSquare className="size-4 text-muted-foreground" />
        {t("knowledge:comments.title")}
        {comments.length > 0 ? (
          <span className="text-muted-foreground text-xs">
            ({comments.length})
          </span>
        ) : null}
      </h2>

      <div className="mt-3 space-y-4">
        {isLoading ? null : comments.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            {t("knowledge:comments.empty")}
          </p>
        ) : (
          comments.map((comment) => {
            const author =
              comment.authorName || t("knowledge:comments.unknownAuthor");
            const removable = Boolean(
              canModerate ||
              (comment.authorId && comment.authorId === user?.id),
            );
            return (
              <article key={comment.id} className="flex gap-2.5">
                {comment.authorImage ? (
                  <img
                    src={comment.authorImage}
                    alt=""
                    className="size-7 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-medium text-[11px] text-muted-foreground">
                    {author.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium text-sm">
                      {author}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {formatTimestamp(comment.createdAt)}
                    </span>
                    {removable ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="ml-auto size-6"
                        aria-label={t("knowledge:comments.delete")}
                        title={t("knowledge:comments.delete")}
                        disabled={deleteComment.isPending}
                        onClick={() => handleDelete(comment.id)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    ) : null}
                  </div>
                  <MarkdownPreview
                    content={comment.content}
                    className="mt-1 space-y-1.5 text-sm"
                  />
                </div>
              </article>
            );
          })
        )}
      </div>

      {canComment ? (
        <div className="mt-4 space-y-2">
          <CommentEditor
            value={draft}
            onChange={setDraft}
            placeholder={t("knowledge:comments.placeholder")}
            onSubmitShortcut={handleSubmit}
            uploadAsset={(file) => uploadKnowledgeAsset(documentId, file)}
            contentClassName="min-h-[80px]"
          />
          <div className="flex justify-end">
            <Button
              size="xs"
              disabled={!draft.trim() || createComment.isPending}
              loading={createComment.isPending}
              onClick={handleSubmit}
            >
              {t("knowledge:comments.submit")}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
