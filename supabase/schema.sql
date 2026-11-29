-- Dawai Saathi (VEYA) - Supabase PostgreSQL Schema & Row Level Security
-- Run this script in your Supabase SQL Editor when connecting a live Supabase project.

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. Caregivers
create table if not exists public.caregivers (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  mobile_number text,
  preferred_language text not null default 'en-IN',
  notification_preferences jsonb not null default '{"medicineConfirmed":true,"medicineDelayed":true,"medicineMissed":true,"healthAlert":true,"voiceInteraction":true}'::jsonb,
  timezone text not null default 'Asia/Kolkata',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. Parents
create table if not exists public.parents (
  id uuid primary key default gen_random_uuid(),
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  full_name text not null,
  relationship text not null check (relationship in ('Father', 'Mother', 'Other')),
  age integer check (age >= 1 and age <= 120),
  gender text,
  mobile_number text,
  preferred_language text not null default 'ta-IN',
  location text,
  address text,
  photo_url text,
  medical_conditions text[] not null default '{}',
  living_arrangement text not null default 'Living alone' check (living_arrangement in ('Living alone', 'With family')),
  reminder_preferences jsonb not null default '{"voiceSpeed":0.92,"autoSpeak":true}'::jsonb,
  is_active boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Prescriptions
create table if not exists public.prescriptions (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  file_name text not null,
  file_url text not null,
  file_type text not null,
  notes text,
  ocr_extracted_text text,
  ocr_medicines jsonb not null default '[]'::jsonb,
  verified boolean not null default false,
  verified_at timestamptz,
  is_demo boolean not null default false,
  uploaded_at timestamptz not null default now()
);

-- 4. Medicines
create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  name text not null,
  category text not null default 'General',
  strength text,
  dosage text not null default '1 tablet',
  color text,
  description text,
  food_instruction text not null default 'After food' check (food_instruction in ('Before food', 'After food', 'With food', 'As prescribed')),
  frequency text not null default 'Daily',
  start_date date not null default current_date,
  end_date date,
  prescription_id uuid references public.prescriptions(id) on delete set null,
  additional_instructions text,
  status text not null default 'active' check (status in ('active', 'paused', 'discontinued')),
  verified_against_prescription boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 5. Reminder Schedules
create table if not exists public.reminder_schedules (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  reminder_time text not null,
  schedule_type text not null default 'Morning' check (schedule_type in ('Morning', 'Afternoon', 'Evening', 'Night', 'Custom')),
  frequency text not null default 'Daily',
  days_of_week text[] not null default array['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  start_date date not null default current_date,
  end_date date,
  food_instructions text not null default 'After food',
  preferred_language text not null default 'ta-IN',
  status text not null default 'active' check (status in ('active', 'paused')),
  last_triggered_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 6. Dose Logs (Parent-reported)
create table if not exists public.dose_logs (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id) on delete cascade,
  reminder_id uuid references public.reminder_schedules(id) on delete set null,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  date date not null default current_date,
  scheduled_time text not null,
  status text not null default 'pending' check (status in ('pending', 'taken', 'delayed', 'missed', 'not_taken')),
  taken_at timestamptz,
  reported_via text not null default 'voice',
  note text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 7. Voice Interactions
create table if not exists public.voice_interactions (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  medicine_id uuid references public.medicines(id) on delete set null,
  reminder_id uuid references public.reminder_schedules(id) on delete set null,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  language text not null default 'ta-IN',
  recognized_text text not null,
  detected_intent text not null,
  spoken_response text,
  confirmation_status text not null default 'recorded',
  consent_granted boolean not null default true,
  engine text not null default 'offline-rules',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 8. Health Alerts
create table if not exists public.health_alerts (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  voice_interaction_id uuid references public.voice_interactions(id) on delete set null,
  symptom text not null,
  severity text not null default 'warning' check (severity in ('info', 'warning', 'critical')),
  status text not null default 'open' check (status in ('open', 'acknowledged', 'resolved')),
  guidance_note text not null default 'If symptoms persist or worsen, seek immediate medical assistance.',
  acknowledged_at timestamptz,
  resolved_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 9. Emergency Contacts
create table if not exists public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents(id) on delete cascade,
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  name text not null,
  relationship_type text not null default 'Secondary family contact',
  phone text not null,
  notes text,
  is_primary boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- 10. Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  caregiver_id uuid not null references public.caregivers(id) on delete cascade,
  parent_id uuid references public.parents(id) on delete cascade,
  type text not null,
  title text not null,
  message text not null,
  is_read boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes for common dashboard & timeline queries
create index if not exists idx_parents_caregiver on public.parents(caregiver_id);
create index if not exists idx_medicines_parent on public.medicines(parent_id);
create index if not exists idx_reminders_parent on public.reminder_schedules(parent_id);
create index if not exists idx_dose_logs_parent_date on public.dose_logs(parent_id, date);
create index if not exists idx_voice_interactions_parent on public.voice_interactions(parent_id, created_at desc);
create index if not exists idx_health_alerts_caregiver on public.health_alerts(caregiver_id, status);
create index if not exists idx_notifications_caregiver on public.notifications(caregiver_id, is_read);

-- Enable Row Level Security (RLS) on all tables
alter table public.caregivers enable row level security;
alter table public.parents enable row level security;
alter table public.prescriptions enable row level security;
alter table public.medicines enable row level security;
alter table public.reminder_schedules enable row level security;
alter table public.dose_logs enable row level security;
alter table public.voice_interactions enable row level security;
alter table public.health_alerts enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.notifications enable row level security;

-- RLS Policies: Caregivers access only their own data
create policy "Caregivers manage own profile" on public.caregivers
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "Caregivers manage own parents" on public.parents
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own prescriptions" on public.prescriptions
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own medicines" on public.medicines
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own reminders" on public.reminder_schedules
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own dose logs" on public.dose_logs
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own voice interactions" on public.voice_interactions
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own health alerts" on public.health_alerts
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own emergency contacts" on public.emergency_contacts
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

create policy "Caregivers manage own notifications" on public.notifications
  for all using (caregiver_id = auth.uid()) with check (caregiver_id = auth.uid());

-- Storage bucket for prescriptions & parent photos (private per caregiver folder)
insert into storage.buckets (id, name, public)
values ('prescriptions', 'prescriptions', false)
on conflict (id) do nothing;
