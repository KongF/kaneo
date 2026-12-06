import type { ReactNode } from "react";

export type OptionMenuItem = {
  value: string;
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  disabled?: boolean;
  hint?: string;
  pinned?: boolean;
};
