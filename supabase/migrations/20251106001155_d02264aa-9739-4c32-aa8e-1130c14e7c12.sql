-- Add SELECT policy for customers to view their own appointments
-- This allows authenticated customers to see appointments where their email matches
-- while maintaining existing business owner access

CREATE POLICY "Customers can view their own appointments"
ON appointment FOR SELECT
USING (
  -- Allow if the user's email matches the appointment's client email
  (auth.jwt() ->> 'email' = client_email)
  OR
  -- Keep existing business owner access
  (business_id IN (
    SELECT id FROM business WHERE owner_id = auth.uid()
  ))
);