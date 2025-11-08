-- Fix RLS policies for all tables

-- Business policies (allow users to see and manage their own business)
DROP POLICY IF EXISTS "Usuário pode ver seu próprio negócio" ON business;
CREATE POLICY "Usuário pode ver seu próprio negócio"
ON business
FOR SELECT
USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Owners can update their business" ON business;
CREATE POLICY "Owners can update their business"
ON business
FOR UPDATE
USING (owner_id = auth.uid());

-- Professional policies
DROP POLICY IF EXISTS "Business owners can manage professionals" ON professional;
CREATE POLICY "Business owners can manage professionals"
ON professional
FOR ALL
USING (business_id IN (SELECT id FROM business WHERE owner_id = auth.uid()))
WITH CHECK (business_id IN (SELECT id FROM business WHERE owner_id = auth.uid()));

-- Service policies  
DROP POLICY IF EXISTS "Business owners can manage services" ON service;
CREATE POLICY "Business owners can manage services"
ON service
FOR ALL
USING (business_id IN (SELECT id FROM business WHERE owner_id = auth.uid()))
WITH CHECK (business_id IN (SELECT id FROM business WHERE owner_id = auth.uid()));

-- Appointment policies
DROP POLICY IF EXISTS "Business owners can view their appointments" ON appointment;
CREATE POLICY "Business owners can view their appointments"
ON appointment
FOR SELECT
USING (business_id IN (SELECT id FROM business WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "Business owners can update their appointments" ON appointment;
CREATE POLICY "Business owners can update their appointments"
ON appointment
FOR UPDATE
USING (business_id IN (SELECT id FROM business WHERE owner_id = auth.uid()));

DROP POLICY IF EXISTS "Anyone can create appointments (for public booking)" ON appointment;
CREATE POLICY "Anyone can create appointments (for public booking)"
ON appointment
FOR INSERT
WITH CHECK (true);