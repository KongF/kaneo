CREATE TABLE "knowledge_asset" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"page_id" text NOT NULL,
	"object_key" text NOT NULL,
	"filename" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"kind" text DEFAULT 'image' NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "knowledge_asset_object_key_unique" UNIQUE("object_key")
);
--> statement-breakpoint
CREATE TABLE "knowledge_page" (
	"id" text PRIMARY KEY NOT NULL,
	"workspace_id" text NOT NULL,
	"parent_id" text,
	"title" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"share_token" text,
	"created_by" text,
	"updated_by" text,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	CONSTRAINT "knowledge_page_share_token_unique" UNIQUE("share_token")
);
--> statement-breakpoint
ALTER TABLE "knowledge_asset" ADD CONSTRAINT "knowledge_asset_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_asset" ADD CONSTRAINT "knowledge_asset_page_id_knowledge_page_id_fk" FOREIGN KEY ("page_id") REFERENCES "public"."knowledge_page"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_asset" ADD CONSTRAINT "knowledge_asset_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_page" ADD CONSTRAINT "knowledge_page_workspace_id_workspace_id_fk" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspace"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_page" ADD CONSTRAINT "knowledge_page_parent_id_knowledge_page_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."knowledge_page"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_page" ADD CONSTRAINT "knowledge_page_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_page" ADD CONSTRAINT "knowledge_page_updated_by_user_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "knowledge_asset_workspaceId_idx" ON "knowledge_asset" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "knowledge_asset_pageId_idx" ON "knowledge_asset" USING btree ("page_id");--> statement-breakpoint
CREATE INDEX "knowledge_page_workspaceId_idx" ON "knowledge_page" USING btree ("workspace_id");--> statement-breakpoint
CREATE INDEX "knowledge_page_parentId_idx" ON "knowledge_page" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "knowledge_page_search_idx" ON "knowledge_page" USING gin (to_tsvector('simple', coalesce("title", '') || ' ' || coalesce("content", '')));--> statement-breakpoint
UPDATE "workspace_role" SET "permission" = jsonb_set("permission"::jsonb, '{knowledge}', '["read"]'::jsonb, true)::text WHERE "role" = 'viewer' AND "permission" ~ '^\s*\{' AND NOT ("permission"::jsonb ? 'knowledge');--> statement-breakpoint
UPDATE "workspace_role" SET "permission" = jsonb_set("permission"::jsonb, '{knowledge}', '["create", "read", "update", "delete"]'::jsonb, true)::text WHERE "role" = 'member' AND "permission" ~ '^\s*\{' AND NOT ("permission"::jsonb ? 'knowledge');--> statement-breakpoint
UPDATE "workspace_role" SET "permission" = jsonb_set("permission"::jsonb, '{knowledge}', '["create", "read", "update", "delete", "share"]'::jsonb, true)::text WHERE "role" = 'admin' AND "permission" ~ '^\s*\{' AND NOT ("permission"::jsonb ? 'knowledge');