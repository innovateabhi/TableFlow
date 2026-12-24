/**
 * Dynamic Browser Branding Utility for TableFlow
 * Updates document title and favicon:
 * - Restaurant portals & customer QR menus use the restaurant's own logo or generated initial icon.
 * - Marketing, Auth, and Super Admin pages use the TableFlow brand favicon.
 */

export interface BrandingOptions {
  restaurantName?: string;
  pageTitle?: string;
  logoUrl?: string;
}

function buildRestaurantInitialFavicon(name: string): string {
  const initial = (name.trim().charAt(0) || 'R').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#C77928"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="24" fill="#FFFFFF">${initial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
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
    favicon.type = options.logoUrl.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png';
  } else if (options.restaurantName && options.restaurantName !== 'Super Admin') {
    favicon.href = buildRestaurantInitialFavicon(options.restaurantName);
    favicon.type = 'image/svg+xml';
  } else {
    favicon.href = '/favicon.png';
    favicon.type = 'image/png';
  }
}
