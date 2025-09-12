CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  on_call_number TEXT NOT NULL,
  on_call_name TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  department_id INTEGER REFERENCES departments(id) NOT NULL,
  phone_number TEXT
);

CREATE TABLE IF NOT EXISTS patient_references (
  id SERIAL PRIMARY KEY,
  patient_id TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  provisional_diagnosis TEXT NOT NULL,
  admitted_dept TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'SENT' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  from_user_id UUID REFERENCES profiles(id) DEFAULT auth.uid(),
  to_department_id INTEGER REFERENCES departments(id) NOT NULL
);

-- 2. Insert sample departments
INSERT INTO departments (name, on_call_number, on_call_name) 
VALUES
  ('Cardiology', '+1234567890', 'On-Call Cardiology'),
  ('Neurology', '+1234567891', 'On-Call Neurology'),
  ('Orthopedics', '+1234567892', 'On-Call Orthopedics'),
  ('Emergency Medicine', '+1234567893', 'On-Call Emergency'),
  ('Internal Medicine', '+1234567894', 'On-Call Internal Medicine'),
  ('Pediatrics', '+1234567895', 'On-Call Pediatrics'),
  ('Surgery', '+1234567896', 'On-Call Surgery'),
  ('Radiology', '+1234567897', 'On-Call Radiology'),
  ('Psychiatry', '+1234567898', 'On-Call Psychiatry'),
  ('Dermatology', '+1234567899', 'On-Call Dermatology'),
  ('Ophthalmology', '+1234567800', 'On-Call Ophthalmology'),
  ('ENT', '+1234567801', 'On-Call ENT'),
  ('Gastroenterology', '+1234567802', 'On-Call Gastroenterology'),
  ('Urology', '+1234567803', 'On-Call Urology'),
  ('Nephrology', '+1234567804', 'On-Call Nephrology'),
  ('Endocrinology', '+1234567805', 'On-Call Endocrinology'),
  ('Hematology', '+1234567806', 'On-Call Hematology'),
  ('Oncology', '+1234567807', 'On-Call Oncology'),
  ('Rheumatology', '+1234567808', 'On-Call Rheumatology'),
  ('Pulmonology', '+1234567809', 'On-Call Pulmonology'),
  ('Infectious Diseases', '+1234567810', 'On-Call Infectious Diseases'),
  ('Obstetrics and Gynecology', '+1234567812', 'On-Call OB/GYN'),
  ('Anesthesiology', '+1234567813', 'On-Call Anesthesiology'),
  ('Physiotherapy', '+1234567817', 'On-Call Physiotherapy'),
  ('Nutrition', '+1234567820', 'On-Call Nutrition'),
  ('Cardiothoracic Surgery', '+1234567831', 'On-Call Cardiothoracic'),
  ('Vascular Surgery', '+1234567832', 'On-Call Vascular'),
  ('Dentistry', '+1234567838', 'On-Call Dentistry')
ON CONFLICT (name) DO UPDATE SET 
  on_call_number = EXCLUDED.on_call_number,
  on_call_name = CASE 
    WHEN departments.on_call_name = '' OR departments.on_call_name IS NULL 
    THEN EXCLUDED.on_call_name 
    ELSE departments.on_call_name 
  END;

-- 3. Set up Row Level Security (RLS)
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_references ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Departments are publicly readable" ON departments;
CREATE POLICY "Departments are publicly readable" ON departments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can update their own department on-call info" ON departments;
CREATE POLICY "Users can update their own department on-call info" ON departments 
  FOR UPDATE TO authenticated 
  USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.department_id = departments.id
    )
  );

DROP POLICY IF EXISTS "Profiles are viewable by authenticated users" ON profiles;
CREATE POLICY "Profiles are viewable by authenticated users" ON profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can create patient references" ON patient_references;
CREATE POLICY "Users can create patient references" ON patient_references FOR INSERT TO authenticated WITH CHECK (auth.uid() = from_user_id);
DROP POLICY IF EXISTS "Users can read references they sent" ON patient_references;
CREATE POLICY "Users can read references they sent" ON patient_references FOR SELECT TO authenticated USING (auth.uid() = from_user_id);
DROP POLICY IF EXISTS "Users can read references sent to their department" ON patient_references;
CREATE POLICY "Users can read references sent to their department" ON patient_references FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.department_id = patient_references.to_department_id));
DROP POLICY IF EXISTS "Users can update references sent to their department" ON patient_references;
CREATE POLICY "Users can update references sent to their department" ON patient_references FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.department_id = patient_references.to_department_id));
DROP POLICY IF EXISTS "Sender can update their own reference" ON patient_references;
CREATE POLICY "Sender can update their own reference" ON patient_references FOR UPDATE TO authenticated USING (auth.uid() = from_user_id);

-- 4. Enable real-time updates
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'patient_references'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE patient_references;
  END IF;
END;
$$;

-- 5. Set up profile trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, department_id)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'name', 'User'),
    COALESCE((new.raw_user_meta_data->>'department_id')::integer, 1)
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();  -- Added the function name and semicolon