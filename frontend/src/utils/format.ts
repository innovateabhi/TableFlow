import { OrderStatus } from '../types';

/**
 * Format currency in Indian Rupees (INR)
 */
export function formatCurrency(amount: number | string | undefined): string {
  if (amount === undefined || amount === null) return '₹0';
  const val = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (Number.isNaN(val)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(val);
}

/**
 * Human-readable order status with styling tokens
 */
export function getOrderStatusBadge(status: OrderStatus | string): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'placed':
      return {
        label: 'Order Placed',
        bg: 'bg-blue-50',
        text: 'text-blue-700',
        border: 'border-blue-200',
      };
    case 'accepted':
      return {
        label: 'Accepted',
        bg: 'bg-purple-50',
        text: 'text-purple-700',
        border: 'border-purple-200',
      };
    case 'preparing':
      return {
        label: 'Preparing in Kitchen',
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        border: 'border-amber-200',
      };
    case 'ready':
      return {
        label: 'Ready to Serve',
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        border: 'border-emerald-200',
      };
    case 'served':
      return {
        label: 'Served',
        bg: 'bg-green-50',
        text: 'text-green-800',
        border: 'border-green-200',
      };
    case 'cancelled':
      return {
        label: 'Cancelled',
        bg: 'bg-rose-50',
        text: 'text-rose-700',
        border: 'border-rose-200',
      };
    default:
      return {
        label: status,
        bg: 'bg-gray-100',
        text: 'text-gray-700',
        border: 'border-gray-200',
      };
  }
}

/**
 * Format date time
 */
export function formatDateTime(isoString?: string): string {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleString('en-IN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Format relative time
 */
export function formatTimeAgo(isoString?: string): string {
  if (!isoString) return '';
  const diffMinutes = Math.floor((new Date().getTime() - new Date(isoString).getTime()) / 60000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const hours = Math.floor(diffMinutes / 60);
  return `${hours}h ago`;
}
