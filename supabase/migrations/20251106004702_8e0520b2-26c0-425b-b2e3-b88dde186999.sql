-- Add specialty and breaks to professional table
ALTER TABLE public.professional 
ADD COLUMN IF NOT EXISTS specialty TEXT,
ADD COLUMN IF NOT EXISTS breaks JSONB DEFAULT '[]'::jsonb;

-- Update business table to support per-day schedules
ALTER TABLE public.business
ADD COLUMN IF NOT EXISTS schedule JSONB DEFAULT '{
  "monday": {"open": "09:00", "close": "19:00", "closed": false},
  "tuesday": {"open": "09:00", "close": "19:00", "closed": false},
  "wednesday": {"open": "09:00", "close": "19:00", "closed": false},
  "thursday": {"open": "09:00", "close": "19:00", "closed": false},
  "friday": {"open": "09:00", "close": "19:00", "closed": false},
  "saturday": {"open": "09:00", "close": "19:00", "closed": false},
  "sunday": {"open": "09:00", "close": "19:00", "closed": true}
}'::jsonb,
ADD COLUMN IF NOT EXISTS holidays JSONB DEFAULT '[]'::jsonb;

-- Add comments for clarity
COMMENT ON COLUMN public.professional.specialty IS 'Professional specialty (e.g., barbeiro, nail designer, cabeleireira)';
COMMENT ON COLUMN public.professional.breaks IS 'Array of break periods: [{"start": "12:00", "end": "13:00"}]';
COMMENT ON COLUMN public.business.schedule IS 'Weekly schedule with open/close times per day';
COMMENT ON COLUMN public.business.holidays IS 'Array of holiday dates when business is closed';