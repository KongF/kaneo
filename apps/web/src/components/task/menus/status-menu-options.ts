import type { OptionMenuItem } from "@/components/common/option-menu/option-menu-item";
import { getColumnIcon } from "@/lib/column";
import { getStatusDisplayLabel } from "@/lib/i18n/domain";

type StatusColumn = {
  slug: string;
  name: string;
  icon?: string | null;
  isFinal: boolean;
};

export function statusMenuOptions(
  columns: StatusColumn[],
  current: string | null | undefined,
  allowedSlugs: string[] | null = null,
): OptionMenuItem[] {
  const restricted = allowedSlugs !== null;
  return columns.map((column) => ({
    value: column.slug,
    label: getStatusDisplayLabel(column.slug, column.name),
    icon: getColumnIcon(column.slug, column.isFinal, column.icon),
    selected: column.slug === current,
    disabled:
      restricted &&
      column.slug !== current &&
      !(allowedSlugs ?? []).includes(column.slug),
  }));
}
