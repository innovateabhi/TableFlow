<?php

namespace App\Services;

use App\Models\EmailLog;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class TransactionalEmailService
{
    public function isSmtpConfigured(): bool
    {
        $mailer = config('mail.default');
        $host = (string) config('mail.mailers.smtp.host', '');
        return $mailer === 'smtp' && $host !== '' && !in_array($host, ['127.0.0.1', 'localhost', 'mailpit'], true);
    }

    public function send(
        string $recipientEmail,
        string $mailableType,
        string $subject,
        string $bodyText,
        ?int $userId = null,
        ?int $restaurantId = null,
        ?string $idempotencyKey = null
    ): EmailLog {
        if ($idempotencyKey !== null) {
            $existing = EmailLog::where('idempotency_key', $idempotencyKey)->first();
            if ($existing) {
                return $existing;
            }
        }

        $log = EmailLog::create([
            'recipient_email' => $recipientEmail,
            'user_id' => $userId,
            'restaurant_id' => $restaurantId,
            'mailable_type' => $mailableType,
            'subject' => $subject,
            'idempotency_key' => $idempotencyKey,
            'status' => 'queued',
            'attempts' => 0,
        ]);

        if (!$this->isSmtpConfigured()) {
            $log->update([
                'status' => 'skipped_unconfigured',
                'error_message' => 'SMTP transport is not configured for live delivery.',
            ]);
            Log::info("Transactional email [{$mailableType}] queued/skipped (SMTP unconfigured) for {$recipientEmail}: {$subject}");
            return $log->fresh();
        }

        try {
            $log->increment('attempts');
            Mail::raw($bodyText, function ($message) use ($recipientEmail, $subject) {
                $message->to($recipientEmail)->subject($subject);
            });
            $log->update([
                'status' => 'sent',
                'sent_at' => now(),
                'error_message' => null,
            ]);
        } catch (\Throwable $e) {
            $log->update([
                'status' => 'failed',
                'error_message' => substr($e->getMessage(), 0, 500),
            ]);
            Log::error("Transactional email [{$mailableType}] failed for {$recipientEmail}: {$e->getMessage()}");
        }

        return $log->fresh();
    }
}
