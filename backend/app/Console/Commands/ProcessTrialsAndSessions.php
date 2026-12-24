<?php

namespace App\Console\Commands;

use App\Models\AppNotification;
use App\Models\EmailVerification;
use App\Models\Subscription;
use Illuminate\Console\Command;

class ProcessTrialsAndSessions extends Command
{
    protected $signature = 'tableflow:maintenance';
    protected $description = 'Process trial expirations, send reminder notifications, and clean up expired OTPs';

    public function handle(): int
    {
        // 1. Mark expired trials
        $expiredTrials = Subscription::with('restaurant')
            ->where('status', 'trial')
            ->whereNotNull('trial_ends_at')
            ->where('trial_ends_at', '<', now())
            ->get();

        foreach ($expiredTrials as $sub) {
            $sub->update(['status' => 'expired']);
            if ($sub->restaurant) {
                $sub->restaurant->update(['status' => 'expired']);
                AppNotification::create([
                    'restaurant_id' => $sub->restaurant_id,
                    'type' => 'trial_expired',
                    'title' => '14-Day Free Trial Expired',
                    'message' => 'Your free trial has ended. Please select an annual plan in Subscription to continue accepting new orders.',
                    'created_at' => now(),
                ]);
            }
        }

        // 2. Trial expiring within 3 days (deduplicated)
        $soonExpiring = Subscription::where('status', 'trial')
            ->whereBetween('trial_ends_at', [now(), now()->addDays(3)])
            ->get();

        foreach ($soonExpiring as $sub) {
            $alreadyNotified = AppNotification::where('restaurant_id', $sub->restaurant_id)
                ->where('type', 'trial_reminder')
                ->where('created_at', '>=', now()->subDays(3))
                ->exists();

            if (!$alreadyNotified) {
                AppNotification::create([
                    'restaurant_id' => $sub->restaurant_id,
                    'type' => 'trial_reminder',
                    'title' => 'Trial Expiring Soon',
                    'message' => 'Your 14-day TableFlow free trial ends soon. Renew to avoid any interruption in table ordering.',
                    'created_at' => now(),
                ]);
            }
        }

        // 3. Clean up stale email verification codes older than 24h
        EmailVerification::where('created_at', '<', now()->subHours(24))->delete();

        $this->info('TableFlow maintenance completed.');
        return self::SUCCESS;
    }
}
