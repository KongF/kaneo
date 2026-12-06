import type { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";
import type { ApiEnvironment } from "../api-environment";
import { createRoute, errorResponse, jsonResponse, z } from "../openapi";
import { getStorageDriver } from "./config";
import {
  InvalidLocalUploadError,
  saveLocalUpload,
  verifyLocalUploadToken,
} from "./local";

const uploadLocalObjectRoute = createRoute({
  method: "put",
  operationId: "uploadLocalStorageObject",
  path: "/storage/local-upload",
  tags: ["Storage"],
  summary: "Upload an object to local storage",
  description:
    "Internal endpoint used when STORAGE_DRIVER=local. The signed query token authorizes a single upload and carries the object key, size, and content type.",
  security: [],
  request: {
    query: z.object({ token: z.string().min(1) }),
  },
  responses: {
    200: jsonResponse("Object stored", z.object({ ok: z.boolean() })),
    400: errorResponse("Invalid upload body or size"),
    403: errorResponse("Missing or expired upload token"),
    404: errorResponse("Local storage is not enabled"),
  },
});

export function registerLocalStorageRoutes(api: OpenAPIHono<ApiEnvironment>) {
  api.openapi(uploadLocalObjectRoute, async (c) => {
    if (getStorageDriver() !== "local") {
      throw new HTTPException(404, { message: "Local storage is not enabled" });
    }

    let payload: ReturnType<typeof verifyLocalUploadToken>;
    try {
      payload = verifyLocalUploadToken(c.req.valid("query").token);
    } catch (error) {
      throw new HTTPException(
        error instanceof InvalidLocalUploadError ? 403 : 400,
        {
          message:
            error instanceof Error ? error.message : "Invalid upload token",
        },
      );
    }

    const contentType = (c.req.header("content-type") ?? "")
      .split(";")[0]
      ?.trim()
      .toLowerCase();
    if (contentType && contentType !== payload.contentType.toLowerCase()) {
      throw new HTTPException(400, {
        message: "Content type does not match the upload token",
      });
    }

    const body = c.req.raw.body;
    if (!body) {
      throw new HTTPException(400, { message: "Upload body is required" });
    }

    try {
      await saveLocalUpload(payload, body);
    } catch (error) {
      if (error instanceof InvalidLocalUploadError) {
        throw new HTTPException(400, { message: error.message });
      }
      console.error("Failed to store local upload:", error);
      throw new HTTPException(500, { message: "Unable to store upload" });
    }

    return c.json({ ok: true }, 200);
  });
}
