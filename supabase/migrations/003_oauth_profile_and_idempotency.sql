-- CARATS OAuth Metadata & Workspace Provisioning Idempotency Migration

-- 1. Deduplicate any pre-existing automations before creating unique index
DELETE FROM public.automations a
USING public.automations b
WHERE a.id > b.id
  AND a.user_id = b.user_id
  AND a.trigger_type = b.trigger_type;

CREATE UNIQUE INDEX IF NOT EXISTS idx_automations_user_trigger_unique
  ON public.automations(user_id, trigger_type);

-- 2. Update handle_new_user() to support Google OAuth user metadata (name / full_name, picture / avatar_url)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'name', ''),
      split_part(COALESCE(NEW.email, 'Operator'), '@', 1)
    ),
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'avatar_url', ''),
      NULLIF(NEW.raw_user_meta_data->>'picture', '')
    )
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.automations (user_id, name, description, trigger_type, schedule_cron, enabled, config)
  VALUES
    (NEW.id, 'Daily Morning Briefing', 'Synthesizes tasks, calendar events, and top priorities into an AI executive briefing every morning.', 'daily_briefing', '0 8 * * *', TRUE, '{"hour": 8}'::jsonb),
    (NEW.id, 'Upcoming Deadline Radar', 'Monitors tasks and project milestones due within the next 48 hours and triggers proactive alerts.', 'deadline_alert', '0 */4 * * *', TRUE, '{"window_hours": 48}'::jsonb),
    (NEW.id, 'Overdue Task Escalation', 'Flags overdue tasks each morning so high-priority commitments never slip silently.', 'overdue_alert', '0 9 * * *', TRUE, '{}'::jsonb),
    (NEW.id, 'Weekly Productivity Digest', 'Compiles completion velocity, focus time, and category metrics every Sunday evening.', 'weekly_summary', '0 18 * * 0', TRUE, '{"day": "sunday"}'::jsonb),
    (NEW.id, 'Workload Rebalance Advisor', 'Detects daily over-capacity (> 6 hours scheduled) and generates an AI rescheduling proposal.', 'workload_rebalance', '0 10 * * *', TRUE, '{"max_daily_minutes": 360}'::jsonb)
  ON CONFLICT (user_id, trigger_type) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
