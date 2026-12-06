import { createFileRoute } from "@tanstack/react-router";
import KnowledgeBaseList from "@/components/knowledge/knowledge-base-list";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/knowledge/",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { workspaceId } = Route.useParams();

  return <KnowledgeBaseList workspaceId={workspaceId} />;
}
