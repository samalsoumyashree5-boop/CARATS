-- CARATS Safe Incremental Refinement Migration
-- 1. Support Light Luxury default theme alongside Black Cherry Dark mode
-- 2. Migrate pre-redesign default dark/midnight/system rows to Warm Ivory Light Luxury ('light')
-- 3. Support 'urgent' task priority while preserving existing 'critical' rows

ALTER TABLE public.user_preferences
  DROP CONSTRAINT IF EXISTS user_preferences_theme_check;

ALTER TABLE public.user_preferences
  ADD CONSTRAINT user_preferences_theme_check
  CHECK (theme IN ('light', 'dark', 'midnight', 'system'));

ALTER TABLE public.user_preferences
  ALTER COLUMN theme SET DEFAULT 'light';

UPDATE public.user_preferences
  SET theme = 'light'
  WHERE theme IN ('dark', 'midnight', 'system') OR theme IS NULL;

ALTER TABLE public.tasks
  DROP CONSTRAINT IF EXISTS tasks_priority_check;

ALTER TABLE public.tasks
  ADD CONSTRAINT tasks_priority_check
  CHECK (priority IN ('low', 'medium', 'high', 'urgent', 'critical'));
