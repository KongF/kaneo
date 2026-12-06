import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useTranslation } from "react-i18next";
import KnowledgeBaseShell from "@/components/knowledge/knowledge-base-shell";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export const Route = createFileRoute(
  "/_layout/_authenticated/dashboard/workspace/$workspaceId/knowledge/$baseId/",
)({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const { workspaceId, baseId } = Route.useParams();

  return (
    <KnowledgeBaseShell workspaceId={workspaceId} baseId={baseId}>
      <Empty className="min-h-[60vh]">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <FileText />
          </EmptyMedia>
          <EmptyTitle>{t("knowledge:emptyDocument.title")}</EmptyTitle>
          <EmptyDescription>
            {t("knowledge:emptyDocument.description")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </KnowledgeBaseShell>
  );
}
