/**
 * Dynamic Browser Branding Utility for TableFlow QR
 * Updates the document title and dynamically replaces the browser favicon
 * with the restaurant's logo when logged in or viewing a customer menu.
 */

export interface BrandingOptions {
  restaurantName?: string;
  pageTitle?: string;
  logoUrl?: string;
}

export function updateBrowserBranding(options: BrandingOptions): void {
  // 1. Update Document Title
  const brandSuffix = 'TableFlow QR';

  if (options.restaurantName && options.pageTitle) {
    document.title = `${options.restaurantName} — ${options.pageTitle} | ${brandSuffix}`;
  } else if (options.restaurantName) {
    document.title = `${options.restaurantName} | ${brandSuffix}`;
  } else if (options.pageTitle) {
    document.title = `${options.pageTitle} | ${brandSuffix}`;
  } else {
    document.title = 'TableFlow QR — Engineering Beyond Boundaries | Softrenix Technologies';
  }

  // 2. Update Browser Favicon dynamically
  if (options.logoUrl) {
    try {
      let favicon = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        document.head.appendChild(favicon);
      }
      favicon.href = options.logoUrl;
      favicon.type = 'image/png';
    } catch (e) {
      console.warn('Unable to set dynamic favicon:', e);
    }
  }
}
