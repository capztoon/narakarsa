DO $$
BEGIN
    CREATE TYPE "post_reaction_type" AS ENUM ('LIKE', 'DISLIKE');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    CREATE TYPE "notification_type" AS ENUM (
        'SYSTEM',
        'FOLLOW',
        'POST_LIKE',
        'POST_COMMENT',
        'ORDER_CREATED'
    );
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "posts"
ADD COLUMN IF NOT EXISTS "category" VARCHAR(100);

CREATE INDEX IF NOT EXISTS "idx_posts_category_created"
ON "posts"("category", "created_at");

CREATE TABLE IF NOT EXISTS "post_comments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "post_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "parent_id" UUID,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_comments_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "post_comments_content_check" CHECK (length(btrim("content")) BETWEEN 1 AND 1000)
);

CREATE INDEX IF NOT EXISTS "idx_post_comments_post_created"
ON "post_comments"("post_id", "created_at");
CREATE INDEX IF NOT EXISTS "idx_post_comments_parent"
ON "post_comments"("parent_id");

ALTER TABLE "post_comments"
ADD CONSTRAINT "post_comments_post_id_fkey"
FOREIGN KEY ("post_id") REFERENCES "posts"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "post_comments"
ADD CONSTRAINT "post_comments_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "post_comments"
ADD CONSTRAINT "post_comments_parent_id_fkey"
FOREIGN KEY ("parent_id") REFERENCES "post_comments"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TABLE IF NOT EXISTS "post_reactions" (
    "post_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "reaction" "post_reaction_type" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "post_reactions_pkey" PRIMARY KEY ("post_id", "user_id")
);

CREATE INDEX IF NOT EXISTS "idx_post_reactions_post_type"
ON "post_reactions"("post_id", "reaction");
CREATE INDEX IF NOT EXISTS "idx_post_reactions_user_created"
ON "post_reactions"("user_id", "created_at");

ALTER TABLE "post_reactions"
ADD CONSTRAINT "post_reactions_post_id_fkey"
FOREIGN KEY ("post_id") REFERENCES "posts"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "post_reactions"
ADD CONSTRAINT "post_reactions_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TABLE IF NOT EXISTS "saved_posts" (
    "post_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "saved_posts_pkey" PRIMARY KEY ("post_id", "user_id")
);

CREATE INDEX IF NOT EXISTS "idx_saved_posts_user_created"
ON "saved_posts"("user_id", "created_at");

ALTER TABLE "saved_posts"
ADD CONSTRAINT "saved_posts_post_id_fkey"
FOREIGN KEY ("post_id") REFERENCES "posts"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "saved_posts"
ADD CONSTRAINT "saved_posts_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TABLE IF NOT EXISTS "user_follows" (
    "follower_user_id" UUID NOT NULL,
    "followed_user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_follows_pkey" PRIMARY KEY ("follower_user_id", "followed_user_id"),
    CONSTRAINT "user_follows_not_self_check" CHECK ("follower_user_id" <> "followed_user_id")
);

CREATE INDEX IF NOT EXISTS "idx_user_follows_followed_created"
ON "user_follows"("followed_user_id", "created_at");

ALTER TABLE "user_follows"
ADD CONSTRAINT "user_follows_follower_user_id_fkey"
FOREIGN KEY ("follower_user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "user_follows"
ADD CONSTRAINT "user_follows_followed_user_id_fkey"
FOREIGN KEY ("followed_user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TABLE IF NOT EXISTS "notifications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "actor_id" UUID,
    "post_id" UUID,
    "type" "notification_type" NOT NULL,
    "title" VARCHAR(255) NOT NULL,
    "detail" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "read_at" TIMESTAMPTZ(6),
    "starred_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "notifications_title_check" CHECK (length(btrim("title")) > 0)
);

CREATE INDEX IF NOT EXISTS "idx_notifications_user_deleted_created"
ON "notifications"("user_id", "deleted_at", "created_at");

ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_actor_id_fkey"
FOREIGN KEY ("actor_id") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE NO ACTION;

ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_post_id_fkey"
FOREIGN KEY ("post_id") REFERENCES "posts"("id")
ON DELETE SET NULL ON UPDATE NO ACTION;

CREATE TABLE IF NOT EXISTS "conversations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "conversation_participants" (
    "conversation_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_read_at" TIMESTAMPTZ(6),
    "starred_at" TIMESTAMPTZ(6),
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "conversation_participants_pkey" PRIMARY KEY ("conversation_id", "user_id")
);

CREATE INDEX IF NOT EXISTS "idx_conversation_participants_user_deleted"
ON "conversation_participants"("user_id", "deleted_at", "joined_at");

ALTER TABLE "conversation_participants"
ADD CONSTRAINT "conversation_participants_conversation_id_fkey"
FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "conversation_participants"
ADD CONSTRAINT "conversation_participants_user_id_fkey"
FOREIGN KEY ("user_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

CREATE TABLE IF NOT EXISTS "messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "conversation_id" UUID NOT NULL,
    "sender_id" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "messages_content_check" CHECK (length(btrim("content")) BETWEEN 1 AND 2000)
);

CREATE INDEX IF NOT EXISTS "idx_messages_conversation_created"
ON "messages"("conversation_id", "created_at");

ALTER TABLE "messages"
ADD CONSTRAINT "messages_conversation_id_fkey"
FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;

ALTER TABLE "messages"
ADD CONSTRAINT "messages_sender_id_fkey"
FOREIGN KEY ("sender_id") REFERENCES "users"("id")
ON DELETE CASCADE ON UPDATE NO ACTION;
