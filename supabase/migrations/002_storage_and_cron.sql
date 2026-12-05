-- CARATS Storage Bucket & Optional Supabase Scheduled Cron Setup

-- 1. Create private 'documents' storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  FALSE,
  20971520, -- 20 MB limit
  ARRAY['application/pdf', 'text/plain']
)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage RLS Policies: Users can only access files inside `<user_id>/...`
DROP POLICY IF EXISTS "Users can upload own documents" ON storage.objects;
CREATE POLICY "Users can upload own documents"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can read own documents" ON storage.objects;
CREATE POLICY "Users can read own documents"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own documents" ON storage.objects;
CREATE POLICY "Users can update own documents"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own documents" ON storage.objects;
CREATE POLICY "Users can delete own documents"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. Optional Supabase pg_cron + pg_net schedule (if running outside Vercel Cron)
-- Replace <YOUR_APP_URL> and <YOUR_CRON_SECRET> and uncomment to run hourly via Supabase pg_cron:
--
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;
--
-- SELECT cron.schedule(
--   'carats-hourly-automations',
--   '0 * * * *',
--   $$
--   SELECT net.http_get(
--     url := 'https://<YOUR_APP_URL>/api/cron/automations',
--     headers := jsonb_build_object('Authorization', 'Bearer <YOUR_CRON_SECRET>')
--   );
--   $$
-- );
