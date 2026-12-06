import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Check, Copy } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import MarkdownPreview from "@/components/knowledge/markdown-preview";
import PageTitle from "@/components/page-title";
import { ThemeToggle } from "@/components/public-project/theme-toggle";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import usePublicKnowledgeDocument from "@/hooks/queries/knowledge/use-public-knowledge-document";
import { extractOutline } from "@/lib/knowledge-content";

export const Route = createFileRoute("/knowledge-share/$token")({
  component: RouteComponent,
});

function RouteComponent() {
  const { t } = useTranslation();
  const { token } = Route.useParams();
  const [copied, setCopied] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const {
    data: document,
    isLoading,
    isError,
  } = usePublicKnowledgeDocument(token);

  const headings = useMemo(
    () => extractOutline(document?.content ?? ""),
    [document?.content],
  );

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleJumpHeading = (index: number) => {
    const nodes = contentRef.current?.querySelectorAll("h1,h2,h3,h4,h5,h6");
    const node = nodes?.[index] as HTMLElement | undefined;
    node?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-8">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !document) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <p role="alert" className="text-muted-foreground text-sm">
          {t("knowledge:share.notFound")}
        </p>
      </div>
    );
  }

  const updatedAt = new Date(document.updatedAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="h-full w-full overflow-y-auto bg-muted/30">
      <PageTitle title={document.title} />
      <div className="flex min-h-full w-full flex-col">
        <header className="sticky top-0 z-10 border-border border-b bg-background/85 backdrop-blur">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-foreground text-background">
                <BookOpen className="size-4" />
              </span>
              <span className="font-semibold">Kaneo</span>
              <span className="truncate text-muted-foreground">
                / {document.baseName}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <ThemeToggle />
              <div className="h-4 w-px bg-border" />
              <Button
                variant="outline"
                size="xs"
                className="shrink-0 gap-1"
                onClick={handleCopyLink}
              >
                {copied ? (
                  <Check className="size-3.5" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied
                  ? t("knowledge:share.copied")
                  : t("knowledge:share.copyLink")}
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 items-start gap-8 px-4 py-8 sm:px-6 lg:py-12">
          {headings.length > 1 ? (
            <aside className="hidden w-56 shrink-0 lg:block">
              <div className="sticky top-20 rounded-lg border border-border bg-background p-3">
                <p className="px-1 font-medium text-muted-foreground text-xs tracking-wide">
                  {t("knowledge:aside.outline")}
                </p>
                <nav className="mt-2 space-y-0.5">
                  {headings.map((heading) => (
                    <button
                      key={`${heading.index}-${heading.text}`}
                      type="button"
                      onClick={() => handleJumpHeading(heading.index)}
                      className="block w-full truncate rounded px-1 py-1 text-left text-muted-foreground text-xs transition-colors hover:bg-accent hover:text-foreground"
                      style={{
                        paddingLeft: `${Math.min(heading.level - 1, 3) * 10 + 4}px`,
                      }}
                    >
                      {heading.text}
                    </button>
                  ))}
                </nav>
              </div>
            </aside>
          ) : null}

          <article className="min-w-0 flex-1 rounded-xl border border-border bg-background px-6 py-10 shadow-sm sm:px-10 lg:px-12">
            <h1 className="font-semibold text-3xl tracking-tight sm:text-4xl">
              {document.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-muted-foreground text-xs">
              <span>{t("knowledge:share.updated", { date: updatedAt })}</span>
              {document.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {document.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-border px-2 py-0.5 text-[11px]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            <div ref={contentRef} className="mt-8 border-border border-t pt-8">
              <MarkdownPreview content={document.content} mode="public" />
            </div>
          </article>
        </main>

        <footer className="border-border border-t bg-background">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 text-muted-foreground text-xs sm:px-6">
            <span>{t("knowledge:share.poweredBy")}</span>
            <span>{t("knowledge:share.readOnly")}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
