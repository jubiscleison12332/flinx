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
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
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
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    logStep("Authenticating user with token");
    
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Get business_id for the user
    const { data: business, error: businessError } = await supabaseClient
      .from("business")
      .select("id")
      .eq("owner_id", user.id)
      .single();

    if (businessError || !business) {
      logStep("No business found for user");
      return new Response(JSON.stringify({ subscribed: false, needsOnboarding: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const businessId = business.id;
    logStep("Found business", { businessId });

    // Check local subscription status first
    const { data: subscription, error: subError } = await supabaseClient
      .from("subscription")
      .select("*")
      .eq("business_id", businessId)
      .single();

    if (subError || !subscription) {
      logStep("No subscription found in database");
      return new Response(JSON.stringify({ subscribed: false, status: "none" }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    logStep("Found subscription", { status: subscription.status, trialEnd: subscription.trial_end_date });

    // Check Stripe status
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    
    if (subscription.stripe_customer_id) {
      const subscriptions = await stripe.subscriptions.list({
        customer: subscription.stripe_customer_id,
        limit: 1,
      });
      
      if (subscriptions.data.length > 0) {
        const stripeSub = subscriptions.data[0];
        const stripeStatus = stripeSub.status;
        const currentPeriodEnd = new Date(stripeSub.current_period_end * 1000).toISOString();
        
        logStep("Stripe subscription found", { 
          stripeStatus, 
          currentPeriodEnd,
          trialEnd: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000).toISOString() : null
        });

        // Update local database if status differs
        if (subscription.status !== stripeStatus) {
          await supabaseClient
            .from("subscription")
            .update({
              status: stripeStatus as any,
              current_period_end: currentPeriodEnd,
            })
            .eq("id", subscription.id);
          
          logStep("Updated local subscription status", { newStatus: stripeStatus });
        }

        const isActive = stripeStatus === "active" || stripeStatus === "trialing";
        
        return new Response(JSON.stringify({
          subscribed: isActive,
          status: stripeStatus,
          currentPeriodEnd,
          trialEnd: stripeSub.trial_end ? new Date(stripeSub.trial_end * 1000).toISOString() : subscription.trial_end_date,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
    }

    // Check if still in trial period based on local data
    if (subscription.status === "trialing" || subscription.status === "trial") {
      const trialEnd = subscription.trial_end_date ? new Date(subscription.trial_end_date) : null;
      const now = new Date();
      
      if (trialEnd && trialEnd > now) {
        logStep("Still in trial period", { trialEnd: trialEnd.toISOString() });
        return new Response(JSON.stringify({
          subscribed: true,
          status: "trialing",
          trialEnd: trialEnd.toISOString(),
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      } else if (trialEnd) {
        // Trial expired, update status
        await supabaseClient
          .from("subscription")
          .update({ status: "expired" })
          .eq("id", subscription.id);
        
        logStep("Trial expired, updated status");
        return new Response(JSON.stringify({
          subscribed: false,
          status: "expired",
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 200,
        });
      }
    }

    logStep("No active subscription found");
    return new Response(JSON.stringify({
      subscribed: subscription.status === "active" || subscription.status === "ativo",
      status: subscription.status,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in check-subscription", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
