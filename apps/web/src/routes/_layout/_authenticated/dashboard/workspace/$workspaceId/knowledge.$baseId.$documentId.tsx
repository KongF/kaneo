import { createFileRoute } from "@tanstack/react-router";
import KnowledgeBaseShell from "@/components/knowledge/knowledge-base-shell";
import KnowledgeDocumentEditor from "@/components/knowledge/knowledge-document-editor";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/knowledge/$baseId/$documentId",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { workspaceId, baseId, documentId } = Route.useParams();

  return (
    <KnowledgeBaseShell
      workspaceId={workspaceId}
      baseId={baseId}
      selectedDocumentId={documentId}
    >
      <KnowledgeDocumentEditor
        workspaceId={workspaceId}
        baseId={baseId}
        documentId={documentId}
      />
    </KnowledgeBaseShell>
  );
}
