-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create enum types
CREATE TYPE business_type AS ENUM ('barbearia', 'salao', 'nail_designer');
CREATE TYPE appointment_status AS ENUM ('pendente', 'confirmado', 'cancelado', 'concluido');
CREATE TYPE subscription_plan AS ENUM ('basico', 'profissional', 'premium');
CREATE TYPE subscription_status AS ENUM ('ativo', 'inativo', 'cancelado', 'trial');
CREATE TYPE day_of_week AS ENUM ('segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado', 'domingo');

-- Table: Business (Estabelecimentos)
CREATE TABLE public.business (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  type business_type NOT NULL,
  address TEXT,
  phone TEXT,
  logo_url TEXT,
  description TEXT,
  opening_time TIME DEFAULT '09:00',
  closing_time TIME DEFAULT '19:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: Professional (Profissionais)
CREATE TABLE public.professional (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  photo_url TEXT,
  available_start TIME DEFAULT '09:00',
  available_end TIME DEFAULT '18:00',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: Professional Availability (Dias disponíveis)
CREATE TABLE public.professional_availability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professional_id UUID NOT NULL REFERENCES public.professional(id) ON DELETE CASCADE,
  day_of_week day_of_week NOT NULL,
  UNIQUE(professional_id, day_of_week)
);

-- Table: Service (Serviços)
CREATE TABLE public.service (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  duration_minutes INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: Professional Services (Serviços que cada profissional oferece)
CREATE TABLE public.professional_service (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  professional_id UUID NOT NULL REFERENCES public.professional(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.service(id) ON DELETE CASCADE,
  UNIQUE(professional_id, service_id)
);

-- Table: Appointment (Agendamentos)
CREATE TABLE public.appointment (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE,
  professional_id UUID NOT NULL REFERENCES public.professional(id) ON DELETE CASCADE,
  service_id UUID NOT NULL REFERENCES public.service(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  client_email TEXT,
  appointment_date DATE NOT NULL,
  appointment_time TIME NOT NULL,
  status appointment_status NOT NULL DEFAULT 'pendente',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table: Subscription (Planos SaaS)
CREATE TABLE public.subscription (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES public.business(id) ON DELETE CASCADE UNIQUE,
  plan subscription_plan NOT NULL DEFAULT 'basico',
  status subscription_status NOT NULL DEFAULT 'trial',
  price DECIMAL(10, 2),
  trial_end_date TIMESTAMPTZ,
  renewal_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_business_owner ON public.business(owner_id);
CREATE INDEX idx_business_slug ON public.business(slug);
CREATE INDEX idx_professional_business ON public.professional(business_id);
CREATE INDEX idx_service_business ON public.service(business_id);
CREATE INDEX idx_appointment_business ON public.appointment(business_id);
CREATE INDEX idx_appointment_professional ON public.appointment(professional_id);
CREATE INDEX idx_appointment_date ON public.appointment(appointment_date, appointment_time);
CREATE INDEX idx_subscription_business ON public.subscription(business_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_business_updated_at BEFORE UPDATE ON public.business
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_professional_updated_at BEFORE UPDATE ON public.professional
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_service_updated_at BEFORE UPDATE ON public.service
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_appointment_updated_at BEFORE UPDATE ON public.appointment
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subscription_updated_at BEFORE UPDATE ON public.subscription
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE public.business ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professional_service ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointment ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Business
CREATE POLICY "Owners can view their business"
  ON public.business FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "Owners can insert their business"
  ON public.business FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update their business"
  ON public.business FOR UPDATE
  USING (auth.uid() = owner_id);

CREATE POLICY "Anyone can view business by slug (for public booking page)"
  ON public.business FOR SELECT
  USING (true);

-- RLS Policies for Professional
CREATE POLICY "Business owners can manage professionals"
  ON public.professional FOR ALL
  USING (
    business_id IN (
      SELECT id FROM public.business WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view professionals (for public booking)"
  ON public.professional FOR SELECT
  USING (true);

-- RLS Policies for Professional Availability
CREATE POLICY "Business owners can manage professional availability"
  ON public.professional_availability FOR ALL
  USING (
    professional_id IN (
      SELECT p.id FROM public.professional p
      INNER JOIN public.business b ON p.business_id = b.id
      WHERE b.owner_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view professional availability"
  ON public.professional_availability FOR SELECT
  USING (true);

-- RLS Policies for Service
CREATE POLICY "Business owners can manage services"
  ON public.service FOR ALL
  USING (
    business_id IN (
      SELECT id FROM public.business WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view services (for public booking)"
  ON public.service FOR SELECT
  USING (true);

-- RLS Policies for Professional Service
CREATE POLICY "Business owners can manage professional services"
  ON public.professional_service FOR ALL
  USING (
    professional_id IN (
      SELECT p.id FROM public.professional p
      INNER JOIN public.business b ON p.business_id = b.id
      WHERE b.owner_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can view professional services"
  ON public.professional_service FOR SELECT
  USING (true);

-- RLS Policies for Appointment
CREATE POLICY "Business owners can view their appointments"
  ON public.appointment FOR SELECT
  USING (
    business_id IN (
      SELECT id FROM public.business WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Business owners can update their appointments"
  ON public.appointment FOR UPDATE
  USING (
    business_id IN (
      SELECT id FROM public.business WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Anyone can create appointments (for public booking)"
  ON public.appointment FOR INSERT
  WITH CHECK (true);

-- RLS Policies for Subscription
CREATE POLICY "Business owners can view their subscription"
  ON public.subscription FOR SELECT
  USING (
    business_id IN (
      SELECT id FROM public.business WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Business owners can update their subscription"
  ON public.subscription FOR UPDATE
  USING (
    business_id IN (
      SELECT id FROM public.business WHERE owner_id = auth.uid()
    )
  );

-- Create storage bucket for business logos and professional photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('business-images', 'business-images', true);

-- Storage RLS Policies
CREATE POLICY "Anyone can view business images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'business-images');

CREATE POLICY "Business owners can upload images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'business-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Business owners can update their images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'business-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Business owners can delete their images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'business-images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );