<?php

namespace App\Services\Payments;

use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Restaurant;
use App\Models\SubscriptionCoupon;
use App\Models\SubscriptionCouponRedemption;

/**
 * Payment verification adapter & server-side pricing/UPI URI builder.
 * Supports Manual UPI Verification now and provides a clean adapter boundary
 * for future authorized payment gateway webhook verification.
 */
class PaymentVerificationService
{
    public const MODE_MANUAL_UPI = 'manual_upi';
    public const MODE_GATEWAY_WEBHOOK = 'gateway_webhook';

    public function getVerificationMode(): string
    {
        return PlatformSetting::getValue('payment_verification_mode') ?? self::MODE_MANUAL_UPI;
    }

    public function isUpiEnabled(): bool
    {
        $val = PlatformSetting::getValue('upi_enabled');
        return $val === null ? true : filter_var($val, FILTER_VALIDATE_BOOLEAN);
    }

    public function buildUpiUri(
        string $upiId,
        string $merchantName,
        string $txRef,
        string $orderRef,
        float $amount
    ): string {
        $params = [
            'pa' => $upiId,
            'pn' => $merchantName,
            'tr' => $txRef,
            'tn' => $orderRef,
            'am' => number_format($amount, 2, '.', ''),
            'cu' => 'INR',
        ];
        return 'upi://pay?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    }

    /**
     * Evaluate coupon eligibility and calculate server-authoritative totals.
     */
    public function calculateBreakdown(
        Plan $plan,
        Restaurant $restaurant,
        bool $isFirstYear,
        ?string $couponCode = null
    ): array {
        $setupAmount = $isFirstYear ? (float) $plan->onboarding_fee : 0.00;
        $recurringAmount = (float) $plan->annual_price;
        $rawSubtotal = round($setupAmount + $recurringAmount, 2);

        $discountAmount = 0.00;
        $appliedCoupon = null;

        if ($couponCode !== null && trim($couponCode) !== '') {
            $code = strtoupper(trim($couponCode));
            $coupon = SubscriptionCoupon::where('code', $code)
                ->where('is_active', true)
                ->where('is_archived', false)
                ->first();

            if (!$coupon) {
                throw new \InvalidArgumentException('Invalid or inactive subscription coupon code.');
            }
            if ($coupon->valid_from && $coupon->valid_from->isFuture()) {
                throw new \InvalidArgumentException('This coupon campaign has not started yet.');
            }
            if ($coupon->valid_until && $coupon->valid_until->isPast()) {
                throw new \InvalidArgumentException('This subscription coupon has expired.');
            }
            if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
                throw new \InvalidArgumentException('This coupon has reached its maximum redemption limit.');
            }
            if ($coupon->max_redemptions_per_restaurant !== null) {
                $usedByRest = SubscriptionCouponRedemption::where('coupon_id', $coupon->id)
                    ->where('restaurant_id', $restaurant->id)
                    ->where('status', 'redeemed')
                    ->count();
                if ($usedByRest >= $coupon->max_redemptions_per_restaurant) {
                    throw new \InvalidArgumentException('You have already used this coupon the maximum number of times.');
                }
            }
            if (!empty($coupon->applicable_plans) && !in_array($plan->code, $coupon->applicable_plans, true)) {
                throw new \InvalidArgumentException("This coupon is not valid for the {$plan->name} plan.");
            }
            if (!empty($coupon->eligible_restaurant_ids) && !in_array($restaurant->id, $coupon->eligible_restaurant_ids, true)) {
                throw new \InvalidArgumentException('This coupon is not eligible for your restaurant account.');
            }
            if ($isFirstYear && !$coupon->first_year_eligible) {
                throw new \InvalidArgumentException('This coupon applies only to annual renewals.');
            }
            if (!$isFirstYear && !$coupon->renewal_eligible) {
                throw new \InvalidArgumentException('This coupon applies only to first-year subscriptions.');
            }
            if ($restaurant->status === 'trial' && !$coupon->trial_to_paid_eligible) {
                throw new \InvalidArgumentException('This coupon is not eligible for trial-to-paid conversions.');
            }
            if ($coupon->min_subtotal !== null && $rawSubtotal < (float) $coupon->min_subtotal) {
                throw new \InvalidArgumentException("Minimum subtotal of INR {$coupon->min_subtotal} is required for this coupon.");
            }

            $scope = $coupon->discount_scope ?: 'both';
            $eligibleBase = match ($scope) {
                'setup_only' => $setupAmount,
                'annual_only' => $recurringAmount,
                default => $rawSubtotal,
            };

            if ($eligibleBase > 0) {
                $discountAmount = $coupon->discount_type === 'percentage'
                    ? round($eligibleBase * ($coupon->discount_value / 100), 2)
                    : (float) $coupon->discount_value;

                if ($coupon->max_discount_amount !== null) {
                    $discountAmount = min($discountAmount, (float) $coupon->max_discount_amount);
                }
                $discountAmount = min($discountAmount, $eligibleBase);
            }

            $appliedCoupon = $coupon;
        }

        $subtotalAfterDiscount = max(0.00, round($rawSubtotal - $discountAmount, 2));
        $gstRate = (float) ($plan->gst_rate ?? 18);
        $gstAmount = round($subtotalAfterDiscount * ($gstRate / 100), 2);
        $totalPayable = round($subtotalAfterDiscount + $gstAmount, 2);

        return [
            'setup_amount' => $setupAmount,
            'recurring_amount' => $recurringAmount,
            'raw_subtotal' => $rawSubtotal,
            'discount_amount' => $discountAmount,
            'subtotal_after_discount' => $subtotalAfterDiscount,
            'gst_rate' => $gstRate,
            'gst_amount' => $gstAmount,
            'total_amount' => $totalPayable,
            'coupon' => $appliedCoupon,
        ];
    }
}
