CREATE TYPE "vendor_application_status" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

ALTER TABLE "users"
ADD COLUMN "username" VARCHAR(30),
ADD COLUMN "gender" VARCHAR(30),
ADD COLUMN "birth_date" DATE,
ADD COLUMN "bio" TEXT;

CREATE UNIQUE INDEX "users_username_key" ON "users"("username");

CREATE TABLE "vendor_applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "owner_user_id" UUID NOT NULL,
    "business_name" VARCHAR(255) NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "business_phone" VARCHAR(20) NOT NULL,
    "business_email" VARCHAR(254) NOT NULL,
    "full_address" TEXT NOT NULL,
    "city" VARCHAR(100) NOT NULL,
    "postal_code" VARCHAR(10),
    "description" TEXT,
    "website_url" VARCHAR(2048),
    "status" "vendor_application_status" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMPTZ(6),
    "review_notes" TEXT,

    CONSTRAINT "vendor_applications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "vendor_applications_owner_user_id_key"
ON "vendor_applications"("owner_user_id");

CREATE INDEX "idx_vendor_applications_status"
ON "vendor_applications"("status");

ALTER TABLE "vendor_applications"
ADD CONSTRAINT "vendor_applications_owner_user_id_fkey"
FOREIGN KEY ("owner_user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;
