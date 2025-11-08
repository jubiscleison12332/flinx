import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CREATE-CHECKOUT] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get plan type from request body (monthly or annual)
    const body = await req.json();
    const planType = body?.planType || "monthly";
    logStep("Plan type", { planType });

    // Get business_id
    const { data: business, error: businessError } = await supabaseClient
      .from("business")
      .select("id")
      .eq("owner_id", user.id)
      .single();

    if (businessError || !business) {
      throw new Error("Business not found for user");
    }

    const businessId = business.id;
    logStep("Found business", { businessId });

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    
    // Check if customer exists
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    let customerId: string;
    
    if (customers.data.length > 0) {
      customerId = customers.data[0].id;
      logStep("Existing customer found", { customerId });
    } else {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          supabase_user_id: user.id,
          business_id: businessId,
        },
      });
      customerId = customer.id;
      logStep("New customer created", { customerId });
    }

    // Update subscription record with customer ID
    const { data: existingSub } = await supabaseClient
      .from("subscription")
      .select("id")
      .eq("business_id", businessId)
      .single();

    if (existingSub) {
      await supabaseClient
        .from("subscription")
        .update({ stripe_customer_id: customerId })
        .eq("id", existingSub.id);
      logStep("Updated subscription with customer ID");
    }

    const origin = req.headers.get("origin") || "http://localhost:5173";
    
    // Price IDs for monthly and annual plans
    const MONTHLY_PRICE_ID = "price_1SQcihRqDhngb0owe2irbJCr";
    const ANNUAL_PRICE_ID = "price_1SRJZ5RqDhngb0owlPqGWX0n";
    
    const priceId = planType === "annual" ? ANNUAL_PRICE_ID : MONTHLY_PRICE_ID;
    const trialDays = planType === "annual" ? 0 : 14; // No trial for annual plan
    
    logStep("Creating checkout session", { priceId, trialDays });
    
    // Create checkout session
    const sessionConfig: any = {
      customer: customerId,
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      subscription_data: {
        metadata: {
          business_id: businessId,
          plan_type: planType,
        },
      },
      success_url: `${origin}/?success=true`,
      cancel_url: `${origin}/?canceled=true`,
      metadata: {
        business_id: businessId,
        user_id: user.id,
        plan_type: planType,
      },
    };

    // Only add trial for monthly plan
    if (trialDays > 0) {
      sessionConfig.subscription_data.trial_period_days = trialDays;
    }

    const session = await stripe.checkout.sessions.create(sessionConfig);

    logStep("Checkout session created", { sessionId: session.id, url: session.url });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in create-checkout", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
