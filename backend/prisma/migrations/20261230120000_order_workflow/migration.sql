CREATE TYPE "catalog_item_type" AS ENUM ('PRODUCT', 'SERVICE');

ALTER TABLE "services"
ADD COLUMN "item_type" "catalog_item_type" NOT NULL DEFAULT 'SERVICE',
ADD COLUMN "form_schema" JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE "order_checkouts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "event_type_id" UUID NOT NULL,
    "payment_method_id" UUID NOT NULL,
    "event_data" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "order_checkouts_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "service_orders"
ADD COLUMN "checkout_id" UUID;

CREATE INDEX "idx_orders_checkout" ON "service_orders"("checkout_id");
CREATE INDEX "idx_order_checkouts_customer_created"
ON "order_checkouts"("customer_id", "created_at");

ALTER TABLE "order_checkouts"
ADD CONSTRAINT "order_checkouts_customer_id_fkey"
FOREIGN KEY ("customer_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "order_checkouts"
ADD CONSTRAINT "order_checkouts_event_type_id_fkey"
FOREIGN KEY ("event_type_id") REFERENCES "event_types"("id")
ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE "order_checkouts"
ADD CONSTRAINT "order_checkouts_payment_method_id_fkey"
FOREIGN KEY ("payment_method_id") REFERENCES "payment_methods"("id")
ON DELETE RESTRICT ON UPDATE NO ACTION;

ALTER TABLE "service_orders"
ADD CONSTRAINT "service_orders_checkout_id_fkey"
FOREIGN KEY ("checkout_id") REFERENCES "order_checkouts"("id")
ON DELETE SET NULL ON UPDATE NO ACTION;

INSERT INTO "event_types" ("name", "description") VALUES
    ('Pernikahan', 'Acara pernikahan dan resepsi'),
    ('Ulang Tahun', 'Perayaan ulang tahun'),
    ('Pertunangan', 'Acara pertunangan'),
    ('Wisuda', 'Perayaan kelulusan atau wisuda'),
    ('Gathering', 'Acara kumpul komunitas atau perusahaan'),
    ('Acara Lainnya', 'Acara dengan kebutuhan khusus')
ON CONFLICT ("name") DO NOTHING;

INSERT INTO "order_statuses" ("code", "name") VALUES
    ('PENDING', 'Menunggu konfirmasi vendor')
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "payment_methods" ("code", "name") VALUES
    ('BANK_TRANSFER', 'Transfer bank'),
    ('CASH', 'Bayar tunai kepada vendor')
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "payment_statuses" ("code", "name") VALUES
    ('PENDING', 'Menunggu pembayaran')
ON CONFLICT ("code") DO NOTHING;
