import { and, eq } from "drizzle-orm";
import type { Context, Next } from "hono";
import { HTTPException } from "hono/http-exception";
import db, { schema } from "../database";
import { ApiError } from "../errors/api-error";
import { isInstanceAdmin } from "../utils/is-instance-admin";
import { missingPermissions } from "../utils/missing-permissions";
import { hasWorkspacePermission } from "../utils/require-workspace-permission";
import type { PermissionMap } from "../utils/role-permissions";
import { satisfies } from "../utils/role-permissions";
import { splitRoles } from "../utils/split-roles";

export const knowledgeRoles = ["viewer", "editor", "admin"] as const;
export type KnowledgeRole = (typeof knowledgeRoles)[number];

export const knowledgeVisibilities = [
  "workspace",
  "members",
  "private",
] as const;
export type KnowledgeVisibility = (typeof knowledgeVisibilities)[number];

const roleRank: Record<KnowledgeRole, number> = {
  viewer: 0,
  editor: 1,
  admin: 2,
};

export function isKnowledgeRole(value: unknown): value is KnowledgeRole {
  return (
    typeof value === "string" &&
    (knowledgeRoles as readonly string[]).includes(value)
  );
}

async function workspaceRoleNames(c: Context, workspaceId: string) {
  const userId = c.get("userId") as string | undefined;
  if (!userId) return [];
  const [member] = await db
    .select({ role: schema.workspaceUserTable.role })
    .from(schema.workspaceUserTable)
    .where(
      and(
        eq(schema.workspaceUserTable.workspaceId, workspaceId),
        eq(schema.workspaceUserTable.userId, userId),
      ),
    )
    .limit(1);
  return splitRoles(member?.role);
}

function assertApiKeyScope(c: Context, permissions: PermissionMap) {
  const scope = (c.get("apiKey") as { permissions?: PermissionMap | null })
    ?.permissions;
  if (scope && !satisfies(scope, permissions)) {
    throw new ApiError(403, {
      message: "Insufficient API key scope",
      code: "API_KEY_SCOPE",
      missingPermissions: missingPermissions(scope, permissions),
    });
  }
}

export async function resolveKnowledgeBaseRole(
  c: Context,
  baseId: string,
  workspaceId: string,
): Promise<KnowledgeRole | null> {
  const [base] = await db
    .select({
      createdBy: schema.knowledgeBaseTable.createdBy,
      visibility: schema.knowledgeBaseTable.visibility,
    })
    .from(schema.knowledgeBaseTable)
    .where(eq(schema.knowledgeBaseTable.id, baseId))
    .limit(1);

  if (!base) {
    throw new HTTPException(404, { message: "Knowledge base not found" });
  }

  const userId = c.get("userId") as string | undefined;
  if (!userId) return null;

  if (await isInstanceAdmin(c)) return "admin";

  const roles = await workspaceRoleNames(c, workspaceId);
  if (roles.includes("owner") || roles.includes("admin")) return "admin";

  if (base.createdBy === userId) return "admin";

  const [member] = await db
    .select({ role: schema.knowledgeBaseMemberTable.role })
    .from(schema.knowledgeBaseMemberTable)
    .where(
      and(
        eq(schema.knowledgeBaseMemberTable.baseId, baseId),
        eq(schema.knowledgeBaseMemberTable.userId, userId),
      ),
    )
    .limit(1);

  if (member && isKnowledgeRole(member.role)) return member.role;

  // Workspace-visible bases inherit the workspace role's knowledge abilities.
  if (base.visibility === "workspace") {
    if (
      await hasWorkspacePermission(c, { knowledge: ["update"] }, workspaceId)
    ) {
      return "editor";
    }
    if (await hasWorkspacePermission(c, { knowledge: ["read"] }, workspaceId)) {
      return "viewer";
    }
  }

  return null;
}

export function requireKnowledgeAccess(options: {
  minRole: KnowledgeRole;
  permissions: PermissionMap;
}) {
  return async (c: Context, next: Next) => {
    const workspaceId = c.get("workspaceId") as string | undefined;
    const baseId = (c.get("knowledgeBaseId") as string | undefined) ?? null;

    if (!workspaceId || !baseId) {
      throw new HTTPException(500, {
        message: "knowledgeBaseId not set in context",
      });
    }
    if (!c.get("userId")) {
      throw new HTTPException(401, { message: "Unauthorized" });
    }

    assertApiKeyScope(c, options.permissions);

    const role = await resolveKnowledgeBaseRole(c, baseId, workspaceId);
    if (!role || roleRank[role] < roleRank[options.minRole]) {
      throw new ApiError(403, {
        message: "Insufficient knowledge base permissions",
        code: "MISSING_PERMISSION",
        missingPermissions: missingPermissions(null, options.permissions),
      });
    }

    c.set("knowledgeRole", role);
    return next();
  };
}

export async function knowledgeListScope(c: Context, workspaceId: string) {
  const userId = c.get("userId") as string | undefined;
  const roles = await workspaceRoleNames(c, workspaceId);
  const workspaceAdmin =
    (await isInstanceAdmin(c)) ||
    roles.includes("owner") ||
    roles.includes("admin");

  return {
    userId: userId ?? "",
    all: workspaceAdmin,
    workspaceVisible:
      workspaceAdmin ||
      (await hasWorkspacePermission(c, { knowledge: ["read"] }, workspaceId)),
  };
}
