import { z } from "../openapi";

export const projectIdParam = z.object({ projectId: z.string() });

export const columnParam = z.object({ id: z.string() });

export const createColumnBody = z.object({
  name: z.string(),
  icon: z.string().optional(),
  color: z.string().optional(),
  isFinal: z.boolean().optional(),
});

export const updateColumnBody = z.object({
  name: z.string().optional(),
  icon: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  isFinal: z.boolean().optional(),
  transitionsRestricted: z.boolean().optional().openapi({
    description:
      "Turns the allowed-transition rule on or off. When off, allowedTransitionSlugs is cleared and tasks may move anywhere.",
  }),
  allowedTransitionSlugs: z.array(z.string()).optional().openapi({
    description:
      "Slugs of the columns a task may move to from this column. Only used while transitionsRestricted is true; an empty array blocks every move.",
  }),
});

export const reorderColumnsBody = z.object({
  columns: z.array(z.object({ id: z.string(), position: z.number() })).openapi({
    description:
      "Every column keeps its new position. Columns from another project are rejected.",
  }),
});
