/*
# Create shared cashier attendance tables

1. New Tables
- `cashier_staff` stores the names of cashiers available for attendance records.
- `cashier_staff.id` is the stable identifier for a cashier.
- `cashier_staff.name` stores the display name and must be unique, ignoring letter case.
- `cashier_staff.created_at` records when the cashier was added.
- `cashier_attendance` stores one attendance entry for a cashier, date, and shift.
- `cashier_attendance.id` is the stable identifier for an attendance entry.
- `cashier_attendance.staff_id` links the entry to `cashier_staff`.
- `cashier_attendance.work_date` stores the shift date.
- `cashier_attendance.shift` stores shift 1 or shift 2.
- `cashier_attendance.work_time` stores the recorded arrival time.
- `cashier_attendance.late_minutes` stores the calculated delay in minutes.
- `cashier_attendance.created_at` records when the entry was created.
- `cashier_settings` stores small shared app settings such as the selected reporting period.
- `cashier_settings.key` is the setting name.
- `cashier_settings.value` is the setting value.
- `cashier_settings.updated_at` records the last update.

2. Data Integrity
- A cashier name is unique without regard to letter case.
- A cashier can have only one attendance record per date and shift.
- Removing a cashier preserves attendance history by setting the staff link to null.

3. Security
- Row Level Security is enabled on every table.
- This no-login, shared workspace grants the anon and authenticated roles only the CRUD access used by the app.
- Four separate CRUD policies are created for each table.

4. Important Notes
- No sign-in or personal user ownership is introduced because the requested app is a shared cashier attendance board.
- Attendance rows keep the recorded name so historical entries remain readable if a staff member is removed.
*/

CREATE TABLE IF NOT EXISTS public.cashier_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS cashier_staff_name_lower_idx
  ON public.cashier_staff (lower(name));

CREATE TABLE IF NOT EXISTS public.cashier_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid REFERENCES public.cashier_staff(id) ON DELETE SET NULL,
  staff_name text NOT NULL,
  work_date date NOT NULL,
  shift smallint NOT NULL CHECK (shift IN (1, 2)),
  work_time time NOT NULL,
  late_minutes integer NOT NULL DEFAULT 0 CHECK (late_minutes >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS cashier_attendance_date_shift_staff_idx
  ON public.cashier_attendance (staff_id, work_date, shift)
  WHERE staff_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS cashier_attendance_work_date_idx
  ON public.cashier_attendance (work_date DESC);

CREATE TABLE IF NOT EXISTS public.cashier_settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.cashier_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashier_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cashier_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.cashier_staff TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cashier_attendance TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cashier_settings TO anon, authenticated;

DROP POLICY IF EXISTS "Shared users can read cashier staff" ON public.cashier_staff;
CREATE POLICY "Shared users can read cashier staff"
  ON public.cashier_staff FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add cashier staff" ON public.cashier_staff;
CREATE POLICY "Shared users can add cashier staff"
  ON public.cashier_staff FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can update cashier staff" ON public.cashier_staff;
CREATE POLICY "Shared users can update cashier staff"
  ON public.cashier_staff FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can delete cashier staff" ON public.cashier_staff;
CREATE POLICY "Shared users can delete cashier staff"
  ON public.cashier_staff FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Shared users can read cashier attendance" ON public.cashier_attendance;
CREATE POLICY "Shared users can read cashier attendance"
  ON public.cashier_attendance FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add cashier attendance" ON public.cashier_attendance;
CREATE POLICY "Shared users can add cashier attendance"
  ON public.cashier_attendance FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can update cashier attendance" ON public.cashier_attendance;
CREATE POLICY "Shared users can update cashier attendance"
  ON public.cashier_attendance FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can delete cashier attendance" ON public.cashier_attendance;
CREATE POLICY "Shared users can delete cashier attendance"
  ON public.cashier_attendance FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Shared users can read cashier settings" ON public.cashier_settings;
CREATE POLICY "Shared users can read cashier settings"
  ON public.cashier_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Shared users can add cashier settings" ON public.cashier_settings;
CREATE POLICY "Shared users can add cashier settings"
  ON public.cashier_settings FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can update cashier settings" ON public.cashier_settings;
CREATE POLICY "Shared users can update cashier settings"
  ON public.cashier_settings FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Shared users can delete cashier settings" ON public.cashier_settings;
CREATE POLICY "Shared users can delete cashier settings"
  ON public.cashier_settings FOR DELETE TO anon, authenticated USING (true);
