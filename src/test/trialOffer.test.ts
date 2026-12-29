// A free trial is promised only to people checkout would really give one to.
import { describe, expect, test } from "vitest";
import { decideCheckout } from "@/lib/api/checkoutEligibility";
import { STRIPE_PRICES } from "@/lib/stripePrices";
import {
  bankLinkOffer,
  checklistBankOffer,
  checkoutButtonLabel,
  checkoutTerms,
  closingLine,
  noPlanLine,
  resolveTrialOffer,
} from "@/lib/trialOffer";

const eligible = (statuses: string[]) => {
  const decision = decideCheckout(statuses.map((status) => ({ status, customerId: "cus_1" })));
  return decision.kind === "checkout" && decision.trial;
};
const everyLine = (offer: Parameters<typeof checkoutButtonLabel>[0]) =>
  [
    checkoutButtonLabel(offer),
    checkoutTerms(offer, "monthly"),
    checkoutTerms(offer, "annual"),
    closingLine(offer),
    noPlanLine(offer),
    ...Object.values(bankLinkOffer(offer)),
    ...Object.values(checklistBankOffer(offer)),
  ].join(" | ");

describe("trial wording", () => {
  test("the amounts come from the price list", () => {
    expect(STRIPE_PRICES.monthly.amount).toBe(10);
    expect(STRIPE_PRICES.annual.amount).toBe(99);
  });

  test("no past plan keeps today's trial wording", () => {
    const offer = resolveTrialOffer({ signedIn: true, loading: false, failed: false, trialEligible: eligible([]) });
    expect(offer).toBe("trial");
    expect(checkoutButtonLabel(offer)).toBe("Start 7-day free trial");
    expect(checkoutTerms(offer, "monthly")).toBe(
      "Card required to start. Free for 7 days, then $10/month. Cancel before day 7 and you won't be charged.",
    );
    expect(checkoutTerms(offer, "annual")).toBe(
      "Card required to start. Free for 7 days, then $99/year. Cancel before day 7 and you won't be charged.",
    );
    expect(closingLine(offer)).toBe("Start your 7-day free trial today and cancel anytime if it's not right for you.");
    expect(bankLinkOffer(offer).button).toBe("Start free trial");
    expect(checklistBankOffer(offer).badge).toBe("Free trial");
  });

  test("a canceled plan gets Subscribe and the charge today, never a trial", () => {
    const offer = resolveTrialOffer({ signedIn: true, loading: false, failed: false, trialEligible: eligible(["canceled"]) });
    expect(offer).toBe("no_trial");
    expect(checkoutButtonLabel(offer)).toBe("Subscribe");
    expect(checkoutTerms(offer, "monthly")).toBe(
      "You've used your free trial. You'll be charged $10 today, then $10/month until you cancel.",
    );
    expect(checkoutTerms(offer, "annual")).toBe(
      "You've used your free trial. You'll be charged $99 today, then $99/year until you cancel.",
    );
    expect(bankLinkOffer(offer).button).toBe("Subscribe");
    expect(bankLinkOffer(offer).terms).toContain("You'll be charged $10 today, then $10/month until you cancel.");
    const text = everyLine(offer).replaceAll("You've used your free trial", "");
    expect(text).not.toMatch(/free trial|7-day|free for 7|won't be charged/i);
  });

  test("while the status is loading, a signed-in person is promised nothing", () => {
    const offer = resolveTrialOffer({ signedIn: true, loading: true, failed: false, trialEligible: null });
    expect(offer).toBe("unknown");
    expect(checkoutButtonLabel(offer)).toBe("Continue to checkout");
    expect(everyLine(offer)).not.toMatch(/trial|free for 7|won't be charged/i);
  });

  test("a failed check is neutral too, even after an earlier answer", () => {
    const offer = resolveTrialOffer({ signedIn: true, loading: false, failed: true, trialEligible: true });
    expect(offer).toBe("unknown");
    expect(checkoutButtonLabel(offer)).toBe("Continue to checkout");
    expect(everyLine(offer)).not.toMatch(/trial|free for 7|won't be charged/i);
    expect(resolveTrialOffer({ signedIn: true, loading: false, failed: false, trialEligible: null })).toBe("unknown");
  });

  test("signed-out visitors keep today's wording", () => {
    expect(resolveTrialOffer({ signedIn: false, loading: true, failed: true, trialEligible: null })).toBe("trial");
  });
});
