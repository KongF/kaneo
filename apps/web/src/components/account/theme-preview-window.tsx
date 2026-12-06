import { cn } from "@/lib/cn";

export type ThemePreviewTone = "light" | "dark" | "feishu" | "feishu-dark";

type ThemePreviewWindowProps = {
  tone: ThemePreviewTone;
  className?: string;
};

// A tiny sketch of the app frame in a fixed palette, so each option shows
// its theme regardless of the theme currently applied.
const TONES: Record<
  ThemePreviewTone,
  { frame: string; panel: string; strong: string; weak: string; block: string }
> = {
  light: {
    frame: "bg-neutral-100",
    panel: "border-black/5 bg-white",
    strong: "bg-black/15",
    weak: "bg-black/5",
    block: "bg-black/4",
  },
  dark: {
    frame: "bg-neutral-950",
    panel: "border-white/10 bg-neutral-900",
    strong: "bg-white/25",
    weak: "bg-white/10",
    block: "bg-white/5",
  },
  feishu: {
    frame: "bg-[#f5f6f7]",
    panel: "border-black/5 bg-white",
    strong: "bg-[#3370ff]",
    weak: "bg-[#eff0f1]",
    block: "bg-[#eff0f1]",
  },
  "feishu-dark": {
    frame: "bg-[#1a1a1a]",
    panel: "border-white/10 bg-[#242426]",
    strong: "bg-[#4e83fd]",
    weak: "bg-white/10",
    block: "bg-white/5",
  },
};

export function ThemePreviewWindow({
  tone,
  className,
}: ThemePreviewWindowProps) {
  const palette = TONES[tone];

  return (
    <span className={cn("flex h-full pt-2.5 pl-2.5", palette.frame, className)}>
      <span
        className={cn(
          "flex flex-1 gap-2 rounded-tl-md border-t border-l p-2.5",
          palette.panel,
        )}
      >
        <span className="flex w-8 shrink-0 flex-col gap-1.5">
          <span className={cn("h-1.5 rounded-full", palette.strong)} />
          <span className={cn("h-1.5 w-6 rounded-full", palette.weak)} />
          <span className={cn("h-1.5 w-7 rounded-full", palette.weak)} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className={cn("h-5 rounded", palette.block)} />
          <span className={cn("h-5 rounded", palette.block)} />
        </span>
      </span>
    </span>
  );
}
