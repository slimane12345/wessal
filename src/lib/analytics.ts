"use client";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    ttq?: {
      page?: () => void;
      track?: (event: string, params?: Record<string, unknown>) => void;
    };
  }
}

export function trackPageView(url: string) {
  if (typeof window === "undefined") return;

  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  if (gaId && typeof window.gtag === "function") {
    window.gtag("config", gaId, { page_path: url });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "PageView");
  }

  if (window.ttq && typeof window.ttq.page === "function") {
    window.ttq.page();
  }
}

export function trackSignUp(role: "CREATOR" | "BRAND" | string) {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "sign_up", { method: "email", user_role: role });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "CompleteRegistration", { content_name: role });
  }

  if (window.ttq && typeof window.ttq.track === "function") {
    window.ttq.track("CompleteRegistration", { content_name: role });
  }
}

export function trackOrderCreated(amount: number, orderId?: string) {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "purchase", {
      transaction_id: orderId,
      value: amount,
      currency: "MAD",
    });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "Purchase", {
      value: amount,
      currency: "MAD",
      content_ids: orderId ? [orderId] : undefined,
      content_type: "product",
    });
  }

  if (window.ttq && typeof window.ttq.track === "function") {
    window.ttq.track("CompletePayment", {
      value: amount,
      currency: "MAD",
      content_id: orderId,
    });
  }
}

export function trackCampaignCreated(budget: number) {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "generate_lead", { value: budget, currency: "MAD" });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "Lead", { value: budget, currency: "MAD" });
  }

  if (window.ttq && typeof window.ttq.track === "function") {
    window.ttq.track("SubmitForm", { value: budget, currency: "MAD" });
  }
}

export function trackDepositSubmitted(amount: number) {
  if (typeof window === "undefined") return;

  if (typeof window.gtag === "function") {
    window.gtag("event", "add_payment_info", { value: amount, currency: "MAD" });
  }

  if (typeof window.fbq === "function") {
    window.fbq("track", "AddPaymentInfo", { value: amount, currency: "MAD" });
  }

  if (window.ttq && typeof window.ttq.track === "function") {
    window.ttq.track("AddPaymentInfo", { value: amount, currency: "MAD" });
  }
}
