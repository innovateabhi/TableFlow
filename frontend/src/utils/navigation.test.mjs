import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveActiveNavId } from './navigation.ts';

const ADMIN_ITEMS = [
  { id: 'admin-overview', path: '/admin/dashboard' },
  { id: 'admin-analytics', path: '/admin/analytics' },
  { id: 'admin-restaurants', path: '/admin/restaurants' },
  { id: 'admin-trials', path: '/admin/restaurants?status=trial' },
  { id: 'admin-leads', path: '/admin/leads' },
  { id: 'admin-onboarding', path: '/admin/restaurants?view=onboarding' },
  { id: 'admin-plans', path: '/admin/subscriptions?tab=plans' },
  { id: 'admin-payments', path: '/admin/subscriptions?tab=payments' },
  { id: 'admin-invoices', path: '/admin/analytics?tab=invoices' },
  { id: 'admin-coupons', path: '/admin/subscriptions?tab=coupons' },
  { id: 'admin-support', path: '/admin/support' },
  { id: 'admin-announcements', path: '/admin/announcements' },
  { id: 'admin-health', path: '/admin/health' },
  { id: 'admin-audit', path: '/admin/audit-logs' },
  { id: 'admin-legal', path: '/admin/support?tab=legal' },
  { id: 'admin-admins', path: '/admin/admins' },
  { id: 'admin-settings', path: '/admin/settings' },
];

const APP_ITEMS = [
  { id: 'app-dashboard', path: '/app/dashboard' },
  { id: 'app-orders', path: '/app/orders' },
  { id: 'app-tables', path: '/app/tables' },
  { id: 'app-menu', path: '/app/menu' },
  { id: 'app-kitchen', path: '/app/kitchen' },
  { id: 'app-waiter', path: '/app/waiter' },
  { id: 'app-billing', path: '/app/billing' },
  { id: 'app-subscription', path: '/app/subscription' },
  { id: 'app-settings', path: '/app/settings' },
];

test('shared base routes resolve to a single active item based on query params', () => {
  assert.equal(resolveActiveNavId('/admin/restaurants', '', ADMIN_ITEMS), 'admin-restaurants');
  assert.equal(resolveActiveNavId('/admin/restaurants', '?status=trial', ADMIN_ITEMS), 'admin-trials');
  assert.equal(resolveActiveNavId('/admin/restaurants', '?view=onboarding', ADMIN_ITEMS), 'admin-onboarding');

  assert.equal(resolveActiveNavId('/admin/subscriptions', '?tab=plans', ADMIN_ITEMS), 'admin-plans');
  assert.equal(resolveActiveNavId('/admin/subscriptions', '?tab=payments', ADMIN_ITEMS), 'admin-payments');
  assert.equal(resolveActiveNavId('/admin/subscriptions', '?tab=coupons', ADMIN_ITEMS), 'admin-coupons');

  assert.equal(resolveActiveNavId('/admin/support', '', ADMIN_ITEMS), 'admin-support');
  assert.equal(resolveActiveNavId('/admin/support', '?tab=legal', ADMIN_ITEMS), 'admin-legal');
  assert.equal(resolveActiveNavId('/admin/analytics', '', ADMIN_ITEMS), 'admin-analytics');
  assert.equal(resolveActiveNavId('/admin/analytics', '?tab=invoices', ADMIN_ITEMS), 'admin-invoices');
});

test('nested detail routes resolve to parent item without activating siblings', () => {
  assert.equal(resolveActiveNavId('/app/subscription/checkout', '?plan=starter', APP_ITEMS), 'app-subscription');
  assert.equal(resolveActiveNavId('/app/subscription/status', '?state=pending', APP_ITEMS), 'app-subscription');
});

test('unmatched routes return null instead of activating multiple items', () => {
  assert.equal(resolveActiveNavId('/admin/unknown', '', ADMIN_ITEMS), null);
});
