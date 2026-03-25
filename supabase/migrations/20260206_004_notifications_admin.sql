-- 04_NOTIFICATIONS_ADMIN.sql
-- Priority: 4 (Run last)
-- Purpose: Notifications, Realtime Updates, and Admin Helpers

-- 1. Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT CHECK (type IN ('info', 'success', 'warning', 'error', 'cancelled')),
    link TEXT,
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Users view own notifications" ON notifications;
    CREATE POLICY "Users view own notifications" ON notifications FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update own notifications" ON notifications;
    CREATE POLICY "Users can update own notifications" ON notifications FOR UPDATE USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "System/Admin can insert notifications" ON notifications;
    CREATE POLICY "System/Admin can insert notifications" ON notifications FOR INSERT WITH CHECK (true);
END $$;


-- 2. Enable Realtime
-- This requires the supabase_realtime publication to exist (default in Supabase)
-- We wrap in a DO block to ignore errors if it already exists or if we're not superuser
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'bookings') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE bookings;
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Skipping realtime setup - likely permission denied or simplified environment';
END;
$$;


-- 3. Secure Getter for Blocked Dates
CREATE OR REPLACE FUNCTION get_blocked_dates_secure()
RETURNS TABLE (blocked_date DATE, reason TEXT)
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT blocked_date, reason FROM blocked_dates;
$$;


-- 4. Admin Helpers
CREATE OR REPLACE FUNCTION admin_update_booking_status(
    p_booking_id UUID,
    p_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin') THEN
        RAISE EXCEPTION 'Unauthorized';
    END IF;

    UPDATE bookings SET status = p_status WHERE id = p_booking_id;
    RETURN jsonb_build_object('success', true);
END;
$$;
