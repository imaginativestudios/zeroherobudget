import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";
import { Resend } from "npm:resend@4.0.0";
import * as React from "npm:react@18.3.1";
import { renderAsync } from "npm:@react-email/components@0.0.22";
import { SubscriptionWelcomeEmail } from "./_templates/subscription-welcome.tsx";
import { PaymentFailedEmail } from "./_templates/payment-failed.tsx";
import { SubscriptionCanceledEmail } from "./_templates/subscription-canceled.tsx";
import { logEmail, updateEmailStatus } from "../_shared/emailLogger.ts";
import { updateProfileForCustomer } from "./profileUpdate.ts";

// Helper to determine plan type from Stripe subscription
// Canonical production origin. Email links previously pointed at the
// zeroherobudget.lovable.app preview host, and at /account-settings, which is
// not a route (the page is /account) -- so every billing link in every
// transactional email 404'd.
const APP_URL = "https://zeroherobudget.com";
const DASHBOARD_URL = `${APP_URL}/dashboard`;
const PORTAL_URL = `${APP_URL}/account`;
const PRICING_URL = `${APP_URL}/pricing`;

// The Basil API version (2025-08-27.basil) removed `current_period_end` from the
// Subscription object; the period now lives on each subscription item. Reading
// the old field yielded undefined, and `new Date(undefined * 1000).toISOString()`
// throws a RangeError -- which took down every subscription event handler.
// Falls back to the legacy top-level field so an older API version still works.
const periodEndSeconds = (subscription: Stripe.Subscription): number | null => {
  const fromItem = subscription.items?.data?.[0]?.current_period_end;
  const legacy = (subscription as unknown as { current_period_end?: number }).current_period_end;
  const seconds = fromItem ?? legacy;
  return typeof seconds === "number" && Number.isFinite(seconds) ? seconds : null;
};

// ISO timestamp for the end of the current period, or null when Stripe did not
// give us one. Callers must handle null rather than writing an Invalid Date.
const periodEndISO = (subscription: Stripe.Subscription): string | null => {
  const seconds = periodEndSeconds(subscription);
  return seconds === null ? null : new Date(seconds * 1000).toISOString();
};

// A trialing subscription's end-of-trial is trial_end; fall back to the period
// end, which equals it while the trial is running.
const trialEndISO = (subscription: Stripe.Subscription): string | null => {
  const seconds = subscription.trial_end ?? periodEndSeconds(subscription);
  return typeof seconds === "number" && Number.isFinite(seconds)
    ? new Date(seconds * 1000).toISOString()
    : null;
};

const getPlanType = (subscription: Stripe.Subscription): 'monthly' | 'annual' => {
  const recurringInterval = subscription.items.data[0]?.price?.recurring?.interval;
  return recurringInterval === 'year' ? 'annual' : 'monthly';
};

// Helper to get display name for plan
const getPlanDisplayName = (planType: 'monthly' | 'annual'): string => {
  return planType === 'annual' ? 'Annual Plan' : 'Monthly Plan';
};

// Helper to format amount with billing period
const formatPlanAmount = (planType: 'monthly' | 'annual', amountCents: number): string => {
  const amount = amountCents / 100;
  return planType === 'annual' ? `$${amount}/year` : `$${amount}/month`;
};

serve(async (req) => {
  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!stripeKey || !webhookSecret || !supabaseUrl || !serviceRoleKey) {
    console.error("Missing environment variables");
    return new Response(JSON.stringify({ error: "Server configuration error" }), { status: 500 });
  }

  const stripe = new Stripe(stripeKey, {
    apiVersion: "2025-08-27.basil",
  });

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    const signature = req.headers.get("stripe-signature");
    
    if (!signature) {
      return new Response(JSON.stringify({ error: "Missing signature" }), { status: 400 });
    }

    const body = await req.text();
    let event: Stripe.Event;
    
    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
    } catch (err) {
      console.error("Signature verification failed:", err.message);
      return new Response(JSON.stringify({ error: "Invalid signature" }), { status: 400 });
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const customerEmail = session.customer_email || session.customer_details?.email;
        const customerId = session.customer as string;
        
        if (!customerEmail) {
          break;
        }

        const subscriptionId = session.subscription as string;
        if (!subscriptionId) {
          break;
        }

        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        const amountCents = subscription.items.data[0]?.price?.unit_amount || 500;
        const status = subscription.status;
        const planType = getPlanType(subscription);
        const planDisplayName = getPlanDisplayName(planType);

        // Set by create-checkout from the verified session.
        const userId = session.metadata?.user_id;
        if (!userId) {
          console.error("Checkout session has no user_id metadata", { sessionId: session.id });
          break;
        }

        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            subscription_status: status === 'trialing' ? 'trialing' : 'active',
            stripe_customer_id: customerId,
            subscription_tier: planType, // Now stores 'monthly' or 'annual'
            subscription_amount: amountCents,
            subscription_end: periodEndISO(subscription),
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId);

        if (updateError) {
          console.error("Failed to update profile:", updateError.message);
        }

        // Send welcome email
        const resendKey = Deno.env.get("RESEND_API_KEY");
        if (resendKey) {
          try {
            const resend = new Resend(resendKey);
            const isTrialing = status === 'trialing';
            const trialEndDate = trialEndISO(subscription);
            const dashboardUrl = DASHBOARD_URL;
            const portalUrl = PORTAL_URL;

            // Log email attempt
            const logId = await logEmail(supabase, {
              recipientEmail: customerEmail,
              emailType: 'subscription_welcome',
              status: 'pending',
              metadata: { planType, planDisplayName, amount: amountCents / 100 },
            });

            // Greeting uses the stored first name when there is one
            const { data: welcomeProfile } = await supabase
              .from('profiles')
              .select('first_name')
              .eq('id', userId)
              .maybeSingle();

            // Render email template
            const welcomeEmail = React.createElement(SubscriptionWelcomeEmail, {
              email: customerEmail,
              firstName: welcomeProfile?.first_name ?? null,
              planType,
              planDisplayName,
              amount: amountCents / 100,
              isTrialing,
              trialEndDate,
              dashboardUrl,
              portalUrl,
            });
            const html = await renderAsync(welcomeEmail);
            // Plain text from the same template; images are left out of it.
            const text = await renderAsync(welcomeEmail, { plainText: true });

            // Send email
            const emailResponse = await resend.emails.send({
              from: "Zero Hero <noreply@notifications.zeroherobudget.com>",
              to: [customerEmail],
              replyTo: "info@zeroherobudget.com",
              subject: "Thank you for subscribing to Zero Hero!",
              html,
              text,
            });

            // Update log with result
            if (logId) {
              if (emailResponse.error) {
                console.error("Failed to send welcome email:", emailResponse.error.message);
                await updateEmailStatus(supabase, logId, 'failed', { errorMessage: emailResponse.error.message });
              } else {
                await updateEmailStatus(supabase, logId, 'sent', { resendId: emailResponse.data?.id });
              }
            }
          } catch (emailErr) {
            console.error("Exception sending welcome email:", emailErr.message);
          }
        }

        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        
        const customer = await stripe.customers.retrieve(customerId);
        if (customer.deleted || !customer.email) {
          break;
        }

        const status = subscription.status;
        const amountCents = subscription.items.data[0]?.price?.unit_amount || 0;
        const planType = getPlanType(subscription);

        let subscriptionStatus: string;
        if (status === 'active') {
          subscriptionStatus = 'active';
        } else if (status === 'trialing') {
          subscriptionStatus = 'trialing';
        } else if (status === 'past_due') {
          subscriptionStatus = 'past_due';
        } else {
          subscriptionStatus = 'canceled';
        }

        await updateProfileForCustomer(supabase, customerId, subscription.metadata?.user_id, {
          subscription_status: subscriptionStatus,
          subscription_tier: subscriptionStatus === 'canceled' ? null : planType,
          subscription_amount: subscriptionStatus === 'canceled' ? null : amountCents,
          subscription_end: periodEndISO(subscription),
          updated_at: new Date().toISOString(),
        });
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = subscription.customer as string;
        
        const customer = await stripe.customers.retrieve(customerId);
        if (customer.deleted || !customer.email) break;

        // Get plan info before clearing it
        const amountCents = subscription.items.data[0]?.price?.unit_amount || 500;
        const planType = getPlanType(subscription);
        const planDisplayName = getPlanDisplayName(planType);
        const accessEndDate = periodEndISO(subscription);

        await updateProfileForCustomer(supabase, customerId, subscription.metadata?.user_id, {
          subscription_status: 'canceled',
          subscription_tier: null,
          subscription_amount: null,
          subscription_end: accessEndDate,
          updated_at: new Date().toISOString(),
        });

        // Send cancellation confirmation email
        const resendKey = Deno.env.get("RESEND_API_KEY");
        if (resendKey) {
          try {
            const resend = new Resend(resendKey);
            const pricingUrl = PRICING_URL;
            const supportEmail = "info@zeroherobudget.com";

            // Log email attempt
            const logId = await logEmail(supabase, {
              recipientEmail: customer.email,
              emailType: 'subscription_canceled',
              status: 'pending',
              metadata: { planType, planDisplayName, accessEndDate },
            });

            // Render email
            const html = await renderAsync(
              React.createElement(SubscriptionCanceledEmail, {
                email: customer.email,
                planDisplayName,
                accessEndDate,
                pricingUrl,
                supportEmail,
              })
            );

            // Send email
            const emailResponse = await resend.emails.send({
              from: "Zero Hero <noreply@notifications.zeroherobudget.com>",
              to: [customer.email],
              replyTo: supportEmail,
              subject: "Your Zero Hero subscription is cancelled",
              html,
            });

            if (logId) {
              if (emailResponse.error) {
                console.error("Failed to send cancellation email:", emailResponse.error.message);
                await updateEmailStatus(supabase, logId, 'failed', { errorMessage: emailResponse.error.message });
              } else {
                await updateEmailStatus(supabase, logId, 'sent', { resendId: emailResponse.data?.id });
              }
            }
          } catch (emailErr) {
            console.error("Exception sending cancellation email:", emailErr.message);
          }
        }

        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;
        
        const customer = await stripe.customers.retrieve(customerId);
        if (customer.deleted || !customer.email) break;

        // Get subscription details for the email
        const subscriptionId = invoice.subscription as string;
        let planType: 'monthly' | 'annual' = 'monthly';
        let planDisplayName = "Monthly Plan";
        let amount = 5;
        let nextRetryDate: string | undefined;
        let subscriptionUserId: string | undefined;

        if (subscriptionId) {
          try {
            const subscription = await stripe.subscriptions.retrieve(subscriptionId);
            const amountCents = subscription.items.data[0]?.price?.unit_amount || 500;
            planType = getPlanType(subscription);
            planDisplayName = getPlanDisplayName(planType);
            amount = amountCents / 100;
            subscriptionUserId = subscription.metadata?.user_id;
            
            // Calculate next retry date (Stripe typically retries after 3-5 days)
            nextRetryDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
          } catch (subErr) {
            console.error("Could not retrieve subscription details:", subErr.message);
          }
        }

        await updateProfileForCustomer(supabase, customerId, subscriptionUserId, {
          subscription_status: 'past_due',
          updated_at: new Date().toISOString(),
        });

        // Send payment failed email
        const resendKey = Deno.env.get("RESEND_API_KEY");
        if (resendKey) {
          try {
            const resend = new Resend(resendKey);
            const portalUrl = PORTAL_URL;
            const supportEmail = "info@zeroherobudget.com";

            // Log email attempt
            const logId = await logEmail(supabase, {
              recipientEmail: customer.email,
              emailType: 'payment_failed',
              status: 'pending',
              metadata: { planType, planDisplayName, amount, invoiceId: invoice.id },
            });

            // Render email
            const html = await renderAsync(
              React.createElement(PaymentFailedEmail, {
                email: customer.email,
                planDisplayName,
                planType,
                amount,
                nextRetryDate,
                portalUrl,
                supportEmail,
              })
            );

            // Send email
            const emailResponse = await resend.emails.send({
              from: "Zero Hero <noreply@notifications.zeroherobudget.com>",
              to: [customer.email],
              replyTo: supportEmail,
              subject: "⚠️ Action needed: We couldn't process your payment",
              html,
            });

            if (logId) {
              if (emailResponse.error) {
                console.error("Failed to send payment failed email:", emailResponse.error.message);
                await updateEmailStatus(supabase, logId, 'failed', { errorMessage: emailResponse.error.message });
              } else {
                await updateEmailStatus(supabase, logId, 'sent', { resendId: emailResponse.data?.id });
              }
            }
          } catch (emailErr) {
            console.error("Exception sending payment failed email:", emailErr.message);
          }
        }

        break;
      }

      default:
        // Unhandled event type
        break;
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Unexpected error in stripe-webhook:", error);
    return new Response(JSON.stringify({ error: "Webhook processing failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
