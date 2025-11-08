-- Add slug column to business table
ALTER TABLE business ADD COLUMN IF NOT EXISTS slug text UNIQUE;

-- Create index for faster slug lookups
CREATE INDEX IF NOT EXISTS idx_business_slug ON business(slug);

-- Function to generate slug from business name
CREATE OR REPLACE FUNCTION generate_slug(business_name text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  base_slug text;
  final_slug text;
  counter integer := 0;
BEGIN
  -- Convert to lowercase, replace spaces and special chars with hyphens
  base_slug := lower(regexp_replace(trim(business_name), '[^a-z0-9]+', '-', 'g'));
  -- Remove leading/trailing hyphens
  base_slug := regexp_replace(base_slug, '^-+|-+$', '', 'g');
  
  final_slug := base_slug;
  
  -- Check if slug exists and increment if needed
  WHILE EXISTS (SELECT 1 FROM business WHERE slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$$;

-- Update existing businesses with slugs
UPDATE business 
SET slug = generate_slug(name) 
WHERE slug IS NULL;

-- Trigger to auto-generate slug on insert if not provided
CREATE OR REPLACE FUNCTION auto_generate_slug()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    NEW.slug := generate_slug(NEW.name);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_auto_generate_slug ON business;
CREATE TRIGGER trigger_auto_generate_slug
BEFORE INSERT ON business
FOR EACH ROW
EXECUTE FUNCTION auto_generate_slug();

-- Public access policies (read-only for booking page)
DROP POLICY IF EXISTS "Anyone can view business by slug (for public booking page)" ON business;
CREATE POLICY "Anyone can view business by slug (for public booking page)"
ON business
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Anyone can view services (for public booking)" ON service;
CREATE POLICY "Anyone can view services (for public booking)"
ON service
FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Anyone can view professionals (for public booking)" ON professional;
CREATE POLICY "Anyone can view professionals (for public booking)"
ON professional
FOR SELECT
USING (true);