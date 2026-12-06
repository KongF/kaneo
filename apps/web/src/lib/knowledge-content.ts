export type KnowledgeOutlineHeading = {
  level: number;
  text: string;
  index: number;
};

function stripInlineMarkdown(value: string) {
  return value.replace(/[*_`~]/g, "").trim();
}

export function extractOutline(markdown: string): KnowledgeOutlineHeading[] {
  const headings: KnowledgeOutlineHeading[] = [];
  let insideFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      insideFence = !insideFence;
      continue;
    }
    if (insideFence) continue;

    const match = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!match) continue;

    headings.push({
      level: match[1].length,
      text: stripInlineMarkdown(match[2]),
      index: headings.length,
    });
  }

  return headings;
}

export function countContentWords(markdown: string): number {
  const text = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)]\([^)]*\)/g, "$1")
    .replace(/[#>*_~-]/g, " ")
    .trim();

  if (!text) return 0;

  const cjk = (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length;
  const words =
    text.replace(/[\u3400-\u9fff\uf900-\ufaff]/g, " ").match(/[a-z0-9]+/gi)
      ?.length ?? 0;

  return cjk + words;
}
