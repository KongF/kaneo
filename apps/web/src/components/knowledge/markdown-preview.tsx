import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { getApiUrl } from "@/fetchers/get-api-url";
import { cn } from "@/lib/cn";

const RELATIVE_ASSET_PREFIX = "/knowledge-asset/";
const AUTHENTICATED_ASSET_PATH = "/knowledge/asset/";

function extractAssetId(value: string) {
  if (value.startsWith(RELATIVE_ASSET_PREFIX)) {
    return value.slice(RELATIVE_ASSET_PREFIX.length).split(/[?#]/)[0];
  }
  const index = value.indexOf(AUTHENTICATED_ASSET_PATH);
  if (index === -1) return null;
  return value.slice(index + AUTHENTICATED_ASSET_PATH.length).split(/[?#]/)[0];
}

function resolveAssetUrl(
  value: string | undefined,
  mode: "private" | "public",
) {
  if (!value) return value;
  const id = extractAssetId(value);
  if (!id) return value;

  if (mode === "public") {
    return getApiUrl(`/knowledge-share/asset/${encodeURIComponent(id)}`);
  }

  return value.startsWith(RELATIVE_ASSET_PREFIX)
    ? getApiUrl(`/knowledge/asset/${encodeURIComponent(id)}`)
    : value;
}

type MarkdownPreviewProps = {
  content: string;
  mode?: "private" | "public";
  className?: string;
};

export default function MarkdownPreview({
  content,
  mode = "private",
  className,
}: MarkdownPreviewProps) {
  return (
    <div
      className={cn(
        "max-w-none space-y-3 text-sm leading-7 [&_a]:text-primary [&_a]:underline [&_blockquote]:border-border [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_h1]:font-semibold [&_h1]:text-2xl [&_h2]:font-semibold [&_h2]:text-xl [&_h3]:font-semibold [&_h3]:text-base [&_img]:max-w-full [&_img]:rounded-lg [&_li]:ml-5 [&_li]:list-disc [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_ul]:space-y-1 [&_li:has(>input[type=checkbox])]:list-none [&_li>input[type=checkbox]]:mr-1.5 [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-border [&_th]:px-2 [&_th]:py-1 [&_th]:text-left [&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1",
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node: _node, href, children, ...props }) => (
            <a
              {...props}
              href={resolveAssetUrl(href, mode)}
              target="_blank"
              rel="noreferrer"
            >
              {children}
            </a>
          ),
          img: ({ node: _node, src, alt, ...props }) => (
            <img
              {...props}
              src={resolveAssetUrl(src, mode)}
              alt={alt ?? ""}
              loading="lazy"
            />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
