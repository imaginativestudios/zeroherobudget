-- Records in migration history the rate limiter that was applied by hand from
-- docs/review/2026-11-28-rate-limits.sql (confirmed live on 2026-12-12:
-- check_rate_limit exists). Every statement is idempotent, so running this
-- against the live database changes nothing; it exists so a database rebuilt
-- from migrations gets the limiter too. Used by supabase/functions/_shared/rateLimit.ts.

CREATE TABLE IF NOT EXISTS public.rate_limits (
  bucket        text        NOT NULL,
  identifier    text        NOT NULL,
  window_start  timestamptz NOT NULL,
  request_count integer     NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, identifier, window_start)
);

-- Only the service role touches this table, and the service role bypasses RLS.
-- RLS on with no policies therefore denies anon and authenticated outright.
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limits FROM anon, authenticated;

CREATE INDEX IF NOT EXISTS rate_limits_window_start_idx
  ON public.rate_limits (window_start);

-- Fixed-window counter. Atomic: the INSERT ... ON CONFLICT DO UPDATE is a
-- single statement, so concurrent callers cannot race past the limit the way a
-- read-then-write would (the same defect the security review found in
-- redeem-beta-code's used_count).
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_bucket         text,
  p_identifier     text,
  p_max            integer,
  p_window_seconds integer
)
RETURNS TABLE (allowed boolean, retry_after integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_window_start timestamptz;
  v_count        integer;
BEGIN
  IF p_window_seconds IS NULL OR p_window_seconds <= 0 THEN
    RAISE EXCEPTION 'p_window_seconds must be positive';
  END IF;

  -- Align to a fixed window so every caller in the same period shares a row.
  v_window_start := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );

  INSERT INTO public.rate_limits (bucket, identifier, window_start, request_count)
  VALUES (p_bucket, p_identifier, v_window_start, 1)
  ON CONFLICT (bucket, identifier, window_start)
  DO UPDATE SET request_count = public.rate_limits.request_count + 1
  RETURNING request_count INTO v_count;

  -- Opportunistic cleanup so the table cannot grow without bound; roughly one
  -- call in a hundred pays for it.
  IF random() < 0.01 THEN
    DELETE FROM public.rate_limits WHERE window_start < now() - interval '1 day';
  END IF;

  IF v_count > p_max THEN
    RETURN QUERY SELECT
      false,
      GREATEST(1, CEIL(EXTRACT(epoch FROM
        (v_window_start + make_interval(secs => p_window_seconds)) - now()
      ))::integer);
  ELSE
    RETURN QUERY SELECT true, 0;
  END IF;
END;
$function$;

-- Callable only by the service role, never from a browser.
REVOKE ALL ON FUNCTION public.check_rate_limit(text, text, integer, integer)
  FROM PUBLIC, anon, authenticated;
