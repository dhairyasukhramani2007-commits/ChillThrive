-- 02_CENTERS_SERVICES.sql
-- Priority: 2 (Run second)
-- Purpose: Centers, Services, and DEFAULT SEED DATA

-- 1. Centers Table
CREATE TABLE IF NOT EXISTS public.centers (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT,
    images TEXT[] DEFAULT ARRAY[]::TEXT[],
    rating NUMERIC DEFAULT 5.0,
    reviews_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    
    phone_number TEXT,
    email TEXT,
    operating_days TEXT[] DEFAULT ARRAY['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],
    
    capacity INTEGER DEFAULT 10,
    amenities_rating DECIMAL(2,1) DEFAULT 4.0,
    manager_id UUID REFERENCES profiles(id),
    
    -- Maps & Location enhancements
    latitude NUMERIC,
    longitude NUMERIC,
    google_maps_link TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE centers ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Public view centers" ON centers;
    CREATE POLICY "Public view centers" ON centers FOR SELECT USING (true);
    
    DROP POLICY IF EXISTS "Admins manage centers" ON centers;
    CREATE POLICY "Admins manage centers" ON centers FOR ALL USING (
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );
END $$;

-- 2. Services Table
CREATE TABLE IF NOT EXISTS public.services (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    duration_minutes INTEGER NOT NULL,
    price NUMERIC NOT NULL,
    image_url TEXT,
    category TEXT, -- 'therapy', 'class', etc.
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
    DROP POLICY IF EXISTS "Public view services" ON services;
    CREATE POLICY "Public view services" ON services FOR SELECT USING (true);
    
    DROP POLICY IF EXISTS "Admins manage services" ON services;
    CREATE POLICY "Admins manage services" ON services FOR ALL USING (
      EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
    );
END $$;

-- 3. SEED DATA: Services (Defaults)
-- Only inserts if table is empty to prevent duplicates
INSERT INTO public.services (name, description, duration_minutes, price, category)
SELECT 'Ice Bath Therapy', 'Immersion in cold water to reduce inflammation', 60, 1500, 'therapy'
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Ice Bath Therapy');

INSERT INTO public.services (name, description, duration_minutes, price, category)
SELECT 'Jacuzzi Therapy', 'Warm bubbling water massage', 45, 1200, 'therapy'
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Jacuzzi Therapy');

INSERT INTO public.services (name, description, duration_minutes, price, category)
SELECT 'Steam Bath', 'Deep cleansing steam session', 30, 800, 'therapy'
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Steam Bath');

INSERT INTO public.services (name, description, duration_minutes, price, category)
SELECT 'Ice + Steam Combo', 'Contrast therapy for maximum recovery', 75, 1999, 'package'
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Ice + Steam Combo');

-- 4. Staff Management RPC
CREATE OR REPLACE FUNCTION manage_center_staff(
    p_operation TEXT,
    p_center_id UUID DEFAULT NULL,
    p_staff_id UUID DEFAULT NULL,
    p_role TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    if p_operation = 'assign' THEN
       -- Future logic for center_staff table
       RETURN jsonb_build_object('success', true);
    END IF;
    RETURN jsonb_build_object('success', false, 'message', 'Not implemented');
END;
$$;
