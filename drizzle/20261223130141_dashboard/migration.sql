CREATE TABLE "products" (
	"id" text PRIMARY KEY,
	"price" integer NOT NULL,
	"old_price" integer,
	CONSTRAINT "products_price_check" CHECK ("price" > 0),
	CONSTRAINT "products_old_price_check" CHECK ("old_price" > "price")
);
--> statement-breakpoint
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "stock" (
	"variant_id" text PRIMARY KEY,
	"product_id" text NOT NULL,
	"quantity" integer NOT NULL,
	CONSTRAINT "stock_quantity_check" CHECK ("quantity" >= 0)
);
--> statement-breakpoint
ALTER TABLE "stock" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "status" text DEFAULT 'nowe' NOT NULL;--> statement-breakpoint
CREATE INDEX "stock_product_id_idx" ON "stock" ("product_id");--> statement-breakpoint
ALTER TABLE "stock" ADD CONSTRAINT "stock_product_id_products_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE;