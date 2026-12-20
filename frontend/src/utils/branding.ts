/**
 * Dynamic Browser Branding Utility for TableFlow
 * Updates the document title and dynamically sets the browser favicon
 * to the restaurant's logo when logged in or viewing a customer menu.
 */

export interface BrandingOptions {
  restaurantName?: string;
  pageTitle?: string;
  logoUrl?: string;
}

export function updateBrowserBranding(options: BrandingOptions): void {
  const brandSuffix = 'TableFlow';

  if (options.restaurantName && options.pageTitle) {
    document.title = `${options.restaurantName} — ${options.pageTitle} | ${brandSuffix}`;
  } else if (options.restaurantName) {
    document.title = `${options.restaurantName} | ${brandSuffix}`;
  } else if (options.pageTitle) {
    document.title = `${options.pageTitle} | ${brandSuffix}`;
  } else {
    document.title = 'TableFlow — By Softrenix Technologies';
  }

  let favicon = document.querySelector<HTMLLinkElement>("link[rel*='icon']");
  if (!favicon) {
    favicon = document.createElement('link');
    favicon.rel = 'icon';
    document.head.appendChild(favicon);
  }

  if (options.logoUrl) {
    favicon.href = options.logoUrl;
    favicon.type = 'image/png';
  } else {
    favicon.href = '/favicon.svg';
    favicon.type = 'image/svg+xml';
  }
}
