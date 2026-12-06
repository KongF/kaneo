CREATE TABLE "column_transition" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"from_column_id" text NOT NULL,
	"to_column_id" text NOT NULL,
	"created_at" timestamp DEFAULT (now() AT TIME ZONE 'utc') NOT NULL
);
--> statement-breakpoint
ALTER TABLE "column_transition" ADD CONSTRAINT "column_transition_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "column_transition" ADD CONSTRAINT "column_transition_from_column_id_column_id_fk" FOREIGN KEY ("from_column_id") REFERENCES "public"."column"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE "column_transition" ADD CONSTRAINT "column_transition_to_column_id_column_id_fk" FOREIGN KEY ("to_column_id") REFERENCES "public"."column"("id") ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
CREATE UNIQUE INDEX "column_transition_from_to_idx" ON "column_transition" USING btree ("from_column_id","to_column_id");--> statement-breakpoint
CREATE INDEX "column_transition_projectId_idx" ON "column_transition" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "column_transition_toColumnId_idx" ON "column_transition" USING btree ("to_column_id");