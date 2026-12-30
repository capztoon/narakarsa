ALTER TABLE "users"
ADD COLUMN IF NOT EXISTS "neon_auth_user_id" VARCHAR(255);

CREATE UNIQUE INDEX IF NOT EXISTS "users_neon_auth_user_id_key"
ON "users"("neon_auth_user_id");

DROP TABLE IF EXISTS "auth_tokens";
DROP TYPE IF EXISTS "auth_token_purpose";

ALTER TABLE "users"
DROP COLUMN IF EXISTS "password_hash",
DROP COLUMN IF EXISTS "email_verified";
