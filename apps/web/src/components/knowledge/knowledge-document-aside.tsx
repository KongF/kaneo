import { useTranslation } from "react-i18next";
import type { KnowledgeOutlineHeading } from "@/lib/knowledge-content";
import { cn } from "@/lib/cn";

type KnowledgeDocumentAsideProps = {
  headings: KnowledgeOutlineHeading[];
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  createdByName?: string | null;
  updatedByName?: string | null;
  onJumpHeading: (index: number) => void;
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function KnowledgeDocumentAside({
  headings,
  wordCount,
  createdAt,
  updatedAt,
  createdByName,
  updatedByName,
  onJumpHeading,
}: KnowledgeDocumentAsideProps) {
  const { t } = useTranslation();

  return (
    <aside className="hidden w-56 shrink-0 flex-col overflow-y-auto border-border border-l xl:flex">
      <div className="border-border border-b px-3 py-3">
        <p className="font-medium text-muted-foreground text-xs">
          {t("knowledge:aside.outline")}
        </p>
        <nav
          className="mt-2 space-y-0.5"
          aria-label={t("knowledge:aside.outline")}
        >
          {headings.length === 0 ? (
            <p className="text-muted-foreground text-xs">
              {t("knowledge:aside.emptyOutline")}
            </p>
          ) : (
            headings.map((heading) => (
              <button
                key={`${heading.index}-${heading.text}`}
                type="button"
                onClick={() => onJumpHeading(heading.index)}
                style={{ paddingLeft: (heading.level - 1) * 10 }}
                className={cn(
                  "block w-full truncate rounded-sm py-1 pr-1 text-left text-xs",
                  "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
                title={heading.text}
              >
                {heading.text}
              </button>
            ))
          )}
        </nav>
      </div>

      <div className="space-y-2 px-3 py-3">
        <p className="font-medium text-muted-foreground text-xs">
          {t("knowledge:aside.info")}
        </p>
        <dl className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              {t("knowledge:aside.creator")}
            </dt>
            <dd className="truncate">
              {createdByName || t("common:people.unknown")}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              {t("knowledge:aside.createdAt")}
            </dt>
            <dd className="truncate">{formatDate(createdAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              {t("knowledge:aside.updatedAt")}
            </dt>
            <dd className="truncate">
              {updatedByName || t("common:people.unknown")} ·{" "}
              {formatDate(updatedAt)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-muted-foreground">
              {t("knowledge:aside.words")}
            </dt>
            <dd>{wordCount}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
