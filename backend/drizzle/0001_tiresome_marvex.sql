DROP INDEX "task_activities_task_created_at_idx";--> statement-breakpoint
ALTER TABLE "task_activities" ADD COLUMN "sequence" bigserial NOT NULL;--> statement-breakpoint
CREATE INDEX "task_activities_task_sequence_idx" ON "task_activities" USING btree ("task_id","sequence");