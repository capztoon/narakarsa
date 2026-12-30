INSERT INTO "roles" ("name", "description")
VALUES ('VENDOR', 'Vendor account')
ON CONFLICT ("name") DO NOTHING;

UPDATE "users"
SET "role_id" = (SELECT "id" FROM "roles" WHERE "name" = 'VENDOR')
WHERE "id" IN (SELECT "owner_user_id" FROM "vendor_applications")
   OR "id" IN (SELECT "owner_user_id" FROM "vendors");
