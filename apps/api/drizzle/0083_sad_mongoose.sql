CREATE TABLE "knowledge_base_member" (
	"id" text PRIMARY KEY NOT NULL,
	"base_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'viewer' NOT NULL,
	"created_by" text,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL,
	"updated_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL
);
--> statement-breakpoint
ALTER TABLE "knowledge_base" ADD COLUMN "visibility" text DEFAULT 'workspace' NOT NULL;--> statement-breakpoint
ALTER TABLE "knowledge_base_member" ADD CONSTRAINT "knowledge_base_member_base_id_knowledge_base_id_fk" FOREIGN KEY ("base_id") REFERENCES "public"."knowledge_base"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_base_member" ADD CONSTRAINT "knowledge_base_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "knowledge_base_member" ADD CONSTRAINT "knowledge_base_member_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "knowledge_base_member_baseId_userId_idx" ON "knowledge_base_member" USING btree ("base_id","user_id");--> statement-breakpoint
CREATE INDEX "knowledge_base_member_userId_idx" ON "knowledge_base_member" USING btree ("user_id");--> statement-breakpoint
INSERT INTO "knowledge_base_member" ("id", "base_id", "user_id", "role", "created_by", "created_at", "updated_at")
SELECT md5(random()::text || clock_timestamp()::text), "id", "created_by", 'admin', "created_by", now(), now()
FROM "knowledge_base"
WHERE "created_by" IS NOT NULL
ON CONFLICT ("base_id", "user_id") DO NOTHING;