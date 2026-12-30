CREATE OR REPLACE FUNCTION public.update_timestamp_column()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$function$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.posts'::regclass
          AND conname = 'posts_rating_check'
    ) THEN
        ALTER TABLE public.posts
            ADD CONSTRAINT posts_rating_check CHECK (rating >= 1 AND rating <= 5);
    END IF;
END;
$$;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conrelid = 'public.vendor_schedules'::regclass
          AND conname = 'provider_schedules_day_of_week_check'
    ) THEN
        ALTER TABLE public.vendor_schedules
            ADD CONSTRAINT provider_schedules_day_of_week_check
            CHECK (day_of_week >= 0 AND day_of_week <= 6);
    END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.update_timestamp_column();
