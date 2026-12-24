/**
 * Privacy-conscious conversion tracking helper for TableFlow.
 * Never collects payment credentials, private restaurant records, or dietary data.
 */
export type ConversionEvent =
  | 'start_free_trial_click'
  | 'registration_completed'
  | 'demo_request_submitted'
  | 'pricing_page_viewed'
  | 'live_demo_clicked'
  | 'subscription_payment_submitted';

export function trackConversionEvent(event: ConversionEvent, metadata?: Record<string, string | number>): void {
  try {
    if (typeof window !== 'undefined' && Array.isArray((window as any).dataLayer)) {
      (window as any).dataLayer.push({
        event: `tableflow_${event}`,
        ...metadata,
      });
    }
  } catch {
    // No-op if analytics is not configured
  }
}
