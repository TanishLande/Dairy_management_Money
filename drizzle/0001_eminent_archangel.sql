ALTER TABLE "settings" ADD COLUMN "high_risk_amount_paise" bigint DEFAULT 1000000 NOT NULL;--> statement-breakpoint
ALTER TABLE "settings" ADD COLUMN "high_risk_days_overdue" integer DEFAULT 30 NOT NULL;--> statement-breakpoint
CREATE INDEX "customer_rates_product_id_idx" ON "customer_rates" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "customers_is_active_idx" ON "customers" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "customers_name_idx" ON "customers" USING btree ("name");--> statement-breakpoint
CREATE INDEX "customers_area_idx" ON "customers" USING btree ("area");--> statement-breakpoint
CREATE INDEX "order_items_order_id_idx" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "order_items_product_id_idx" ON "order_items" USING btree ("product_id");--> statement-breakpoint
CREATE INDEX "payments_customer_khata_month_idx" ON "payments" USING btree ("customer_id","khata_month");--> statement-breakpoint
CREATE INDEX "payments_date_idx" ON "payments" USING btree ("date");--> statement-breakpoint
CREATE INDEX "reminder_logs_customer_sent_at_idx" ON "reminder_logs" USING btree ("customer_id","sent_at");--> statement-breakpoint
CREATE INDEX "reminder_logs_sent_at_idx" ON "reminder_logs" USING btree ("sent_at");--> statement-breakpoint
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_action_idx" ON "audit_logs" USING btree ("action");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_idx" ON "audit_logs" USING btree ("entity");