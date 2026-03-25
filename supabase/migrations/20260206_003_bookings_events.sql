-- 03_BOOKINGS_EVENTS.sql
-- Priority: 3 (Run third)
-- Purpose: Bookings, Events, Time Slots (with SEED DATA)

-- 1. Support Tables (Time Slots)
CREATE TABLE IF NOT EXISTS public.time_slots (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    slot_time TEXT NOT NULL UNIQUE,
    capacity INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true
);

ALTER TABLE time_slots ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Public view slots" ON time_slots;
    CREATE POLICY "Public view slots" ON time_slots FOR SELECT USING (true);
END $$;

-- SEED DATA: Time Slots
INSERT INTO public.time_slots (slot_time, capacity) VALUES 
('09:00 AM', 4), ('10:00 AM', 4), ('11:00 AM', 4), ('12:00 PM', 4),
('01:00 PM', 4), ('02:00 PM', 4), ('03:00 PM', 4), ('04:00 PM', 4),
('05:00 PM', 4), ('06:00 PM', 4), ('07:00 PM', 4), ('08:00 PM', 4)
ON CONFLICT (slot_time) DO NOTHING;

-- 2. Support Tables (Blocked Dates)
CREATE TABLE IF NOT EXISTS public.blocked_dates (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    blocked_date DATE NOT NULL UNIQUE,
    reason TEXT,
    created_by UUID REFERENCES profiles(id)
);

ALTER TABLE blocked_dates ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Public view blocked" ON blocked_dates;
    CREATE POLICY "Public view blocked" ON blocked_dates FOR SELECT USING (true);
END $$;


-- 3. Bookings Table
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES profiles(id),
    service_id UUID REFERENCES services(id),
    center_id UUID REFERENCES centers(id),
    
    booking_date DATE NOT NULL,
    time_slot TEXT NOT NULL,
    
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'rescheduled')),
    payment_status TEXT DEFAULT 'pending',
    payment_amount NUMERIC,
    payment_method TEXT,
    
    customer_name TEXT,
    customer_email TEXT,
    customer_phone TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    cancellation_reason TEXT,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancelled_by UUID
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Users view own bookings" ON bookings;
    CREATE POLICY "Users view own bookings" ON bookings FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Admins view all bookings" ON bookings;
    CREATE POLICY "Admins view all bookings" ON bookings FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND (role = 'admin' OR role = 'staff'))
    );
    
    DROP POLICY IF EXISTS "Users create bookings" ON bookings;
    CREATE POLICY "Users create bookings" ON bookings FOR INSERT WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users update own bookings" ON bookings;
    CREATE POLICY "Users update own bookings" ON bookings FOR UPDATE USING (auth.uid() = user_id);
END $$;


-- 4. Events System
CREATE TABLE IF NOT EXISTS public.events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    location TEXT,
    capacity INTEGER,
    registered_count INTEGER DEFAULT 0,
    price NUMERIC DEFAULT 0,
    image_url TEXT,
    is_visible BOOLEAN DEFAULT true,
    organizer_id UUID REFERENCES profiles(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Public view events" ON events;
    CREATE POLICY "Public view events" ON events FOR SELECT USING (is_visible = true);
    
    DROP POLICY IF EXISTS "Admins manage events" ON events;
    CREATE POLICY "Admins manage events" ON events FOR ALL USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );
END $$;

-- 4.1 Event Registrations (Junction Table)
CREATE TABLE IF NOT EXISTS public.event_registrations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
    registered_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    status TEXT DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
    UNIQUE(event_id, user_id)
);

ALTER TABLE event_registrations ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Users view own registrations" ON event_registrations;
    CREATE POLICY "Users view own registrations" ON event_registrations FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Admins view all registrations" ON event_registrations;
    CREATE POLICY "Admins view all registrations" ON event_registrations FOR SELECT USING (
        EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );
    
    -- Users can register (insert)
    DROP POLICY IF EXISTS "Users can register" ON event_registrations;
    CREATE POLICY "Users can register" ON event_registrations FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    -- Users can cancel (update)
    DROP POLICY IF EXISTS "Users can update own registration" ON event_registrations;
    CREATE POLICY "Users can update own registration" ON event_registrations FOR UPDATE USING (auth.uid() = user_id);
END $$;


-- 5. Booking Availability RPC
CREATE OR REPLACE FUNCTION get_total_bookings_for_date(target_date DATE)
RETURNS TABLE (slot_time TEXT, total_count BIGINT)
LANGUAGE sql
SECURITY DEFINER
AS $$
    SELECT time_slot, COUNT(*) as total_count
    FROM bookings
    WHERE booking_date = target_date 
    AND status != 'cancelled'
    GROUP BY time_slot;
$$;


-- 6. Cancel Booking RPC
CREATE OR REPLACE FUNCTION customer_cancel_booking(
  p_booking_id uuid,
  p_user_email text,
  p_reason text DEFAULT 'Other',
  p_details text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_booking_record RECORD;
  v_requesting_user_id uuid;
BEGIN
  -- Validate User
  SELECT id INTO v_requesting_user_id FROM profiles WHERE email = p_user_email;
  IF v_requesting_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'User not found');
  END IF;

  -- Get Booking
  SELECT * INTO v_booking_record FROM bookings WHERE id = p_booking_id;
  IF v_booking_record.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Booking not found');
  END IF;

  -- Validate Ownership
  IF v_booking_record.user_id != v_requesting_user_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- Update
  UPDATE bookings 
  SET 
    status = 'cancelled',
    cancellation_reason = p_reason || COALESCE(' - ' || p_details, ''),
    cancelled_at = now(),
    cancelled_by = v_requesting_user_id
  WHERE id = p_booking_id;

  RETURN jsonb_build_object('success', true);
END;
$$;

-- 7. Event Registration Helper (Optional but reliable)
CREATE OR REPLACE FUNCTION register_for_event(p_event_id UUID, p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_capacity INT;
    v_current_count INT;
BEGIN
    -- Check capacity
    SELECT capacity, registered_count INTO v_capacity, v_current_count 
    FROM events WHERE id = p_event_id;
    
    IF v_current_count >= v_capacity THEN
        RETURN jsonb_build_object('success', false, 'error', 'Event is full');
    END IF;

    -- Insert registration
    INSERT INTO event_registrations (event_id, user_id) VALUES (p_event_id, p_user_id);
    
    -- Update count
    UPDATE events SET registered_count = registered_count + 1 WHERE id = p_event_id;
    
    RETURN jsonb_build_object('success', true);
EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object('success', false, 'error', 'Already registered');
END;
$$;
