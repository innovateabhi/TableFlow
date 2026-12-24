<?php

namespace App\Services;

use App\Models\LegalAcceptance;
use App\Models\LegalPolicy;
use App\Models\PlatformSetting;
use Illuminate\Http\Request;

class LegalComplianceService
{
    public const POLICY_SLUGS = [
        'terms',
        'privacy',
        'refund-policy',
        'subscription-policy',
        'cookie-policy',
        'acceptable-use',
        'customer-ordering-terms',
        'data-processing-agreement',
        'data-retention',
        'support-policy',
        'security',
        'grievance',
    ];

    public function getBusinessLegalInfo(): array
    {
        $info = [
            'brand_name' => PlatformSetting::getValue('legal_brand_name') ?: 'TableFlow',
            'business_name' => PlatformSetting::getValue('legal_business_name') ?: 'Softrenix Technologies',
            'registered_entity_name' => PlatformSetting::getValue('legal_entity_name') ?: '',
            'entity_type' => PlatformSetting::getValue('legal_entity_type') ?: '',
            'registered_address' => PlatformSetting::getValue('legal_registered_address') ?: '',
            'support_email' => PlatformSetting::getValue('legal_support_email') ?: '',
            'support_phone' => PlatformSetting::getValue('legal_support_phone') ?: '',
            'grievance_contact' => PlatformSetting::getValue('legal_grievance_contact') ?: '',
            'privacy_contact' => PlatformSetting::getValue('legal_privacy_contact') ?: '',
            'security_contact' => PlatformSetting::getValue('legal_security_contact') ?: '',
            'gstin' => PlatformSetting::getValue('gst_number') ?: '',
            'registration_identifiers' => PlatformSetting::getValue('legal_registration_ids') ?: '',
            'official_website' => PlatformSetting::getValue('legal_website') ?: 'https://tableflow.softrenix.com',
        ];

        $mandatory = [
            'registered_entity_name' => 'Registered legal entity name',
            'entity_type' => 'Legal entity type',
            'registered_address' => 'Registered business address',
            'support_email' => 'Business support email',
            'support_phone' => 'Business telephone',
            'grievance_contact' => 'Grievance Officer contact',
            'privacy_contact' => 'Privacy contact',
            'security_contact' => 'Security reporting contact',
        ];

        $missing = [];
        foreach ($mandatory as $key => $label) {
            if (trim((string) $info[$key]) === '') {
                $missing[] = $label;
            }
        }

        $info['missing_mandatory_fields'] = $missing;
        return $info;
    }

    public function ensureDefaultDrafts(): void
    {
        if (LegalPolicy::count() >= count(self::POLICY_SLUGS)) {
            return;
        }

        $drafts = $this->defaultDraftDefinitions();
        foreach ($drafts as $draft) {
            $exists = LegalPolicy::where('slug', $draft['slug'])->exists();
            if (!$exists) {
                $json = json_encode($draft['sections']);
                LegalPolicy::create([
                    'slug' => $draft['slug'],
                    'title' => $draft['title'],
                    'version' => '1.0-draft',
                    'status' => 'draft',
                    'effective_date' => null,
                    'content_hash' => hash('sha256', $json ?: $draft['title']),
                    'summary' => $draft['summary'],
                    'sections' => $draft['sections'],
                ]);
            }
        }
    }

    public function recordAcceptance(
        ?int $userId,
        ?int $restaurantId,
        array $slugs,
        string $method,
        ?Request $request = null
    ): void {
        $this->ensureDefaultDrafts();
        foreach ($slugs as $slug) {
            $policy = LegalPolicy::where('slug', $slug)
                ->orderByRaw("CASE WHEN status = 'published' THEN 0 ELSE 1 END")
                ->orderByDesc('id')
                ->first();

            if ($policy) {
                LegalAcceptance::create([
                    'user_id' => $userId,
                    'restaurant_id' => $restaurantId,
                    'policy_slug' => $policy->slug,
                    'policy_version' => $policy->version,
                    'content_hash' => $policy->content_hash,
                    'acceptance_method' => $method,
                    'ip_address' => $request?->ip(),
                    'user_agent' => $request ? substr((string) $request->userAgent(), 0, 500) : null,
                    'accepted_at' => now(),
                ]);
            }
        }
    }

    private function defaultDraftDefinitions(): array
    {
        return [
            [
                'slug' => 'terms',
                'title' => 'SaaS Terms of Service',
                'summary' => 'Commercial terms governing restaurant use of the TableFlow QR ordering, kitchen, POS, and management platform.',
                'sections' => [
                    ['heading' => '1. Contracting Parties & Scope', 'body' => 'These Terms of Service govern access to TableFlow, a restaurant QR menu, table ordering, kitchen display, and billing software platform operated by Softrenix Technologies ("Softrenix"). By creating an account, the registering person confirms authority to bind the restaurant business.'],
                    ['heading' => '2. Software Role vs. Restaurant Responsibilities', 'body' => 'TableFlow provides software tools only. Each restaurant is solely responsible for food preparation, food safety, FSSAI and statutory licenses, menu pricing, allergen and ingredient disclosures, order fulfillment, customer refunds, and applicable food-service tax billing.'],
                    ['heading' => '3. Accounts, Staff & Plan Entitlements', 'body' => 'Owners must keep credentials confidential and assign individual staff accounts within their active plan limits (Starter: 1 outlet, 10 tables, 10 combined waiter/kitchen, 2 cashiers, 1 manager; Professional: 1 outlet, 30 tables, 40 combined waiter/kitchen, 5 cashiers, 3 managers; Business: up to 3 outlets, unlimited tables and staff).'],
                    ['heading' => '4. Trials, Subscriptions & Taxes', 'body' => 'Eligible new restaurants receive a 14-day free trial with no automatic billing at expiry. Paid annual subscriptions include a one-time setup and training fee in the first year only; subsequent annual renewals exclude setup fees. Applicable GST is charged separately as configured.'],
                    ['heading' => '5. Intellectual Property & Restaurant Content', 'body' => 'Softrenix retains ownership of the TableFlow platform and codebase. Restaurants retain ownership of their menus, logos, photographs, and customer order records.'],
                    ['heading' => '6. Suspension, Termination & Data Export', 'body' => 'Accounts may be suspended for security violations, fraudulent payment evidence, or non-payment after notice. Expired subscriptions preserve historical data for export during the retention window.'],
                    ['heading' => '7. Governing Law & Legal Review Notice', 'body' => 'This document is a draft for review under applicable Indian law. Final jurisdiction, liability provisions, and dispute resolution terms require business-owner and legal counsel approval before commercial publication.'],
                ],
            ],
            [
                'slug' => 'privacy',
                'title' => 'Privacy Policy',
                'summary' => 'How TableFlow collects, processes, stores, and protects restaurant, staff, and dining guest data under applicable Indian privacy law.',
                'sections' => [
                    ['heading' => '1. Information We Collect', 'body' => 'We collect restaurant business details, owner and staff account information (name, email, phone, role), dine-in order and table session records, subscription payment UTR references and optional screenshots, support tickets, and technical security logs.'],
                    ['heading' => '2. Guest QR Ordering Privacy', 'body' => 'Guests scanning a restaurant table QR code can browse menus and place dine-in orders without creating an account or providing unnecessary personal information.'],
                    ['heading' => '3. Purposes & Lawful Grounds', 'body' => 'Data is processed strictly to provide QR ordering, kitchen/waiter/cashier workflows, SaaS billing verification, customer support, and platform security under the Digital Personal Data Protection Act, 2023 (and phased Rules, 2025) and applicable IT Rules.'],
                    ['heading' => '4. Storage, Sharing & Subprocessors', 'body' => 'Each restaurant tenant is logically isolated. Data is shared only with authorized infrastructure, hosting, or email delivery providers configured by Softrenix, never sold to third parties.'],
                    ['heading' => '5. Data Principal Rights & Grievance Redressal', 'body' => 'Authorized users may request access, correction, data export, or account deletion through the Legal Centre or Support portal, or contact the designated Grievance Officer listed in Business Legal Information.'],
                ],
            ],
            [
                'slug' => 'data-processing-agreement',
                'title' => 'Data Processing Agreement (DPA)',
                'summary' => 'Defines Data Fiduciary / Controller and Data Processor responsibilities between subscribing restaurants and Softrenix Technologies.',
                'sections' => [
                    ['heading' => '1. Role Allocation', 'body' => 'For restaurant operational data (menus, table sessions, dine-in orders, staff records), the Restaurant acts as the primary controller/fiduciary and Softrenix processes data on documented instructions. For SaaS account billing, invoices, fraud prevention, and platform security logs, Softrenix acts as an independent controller/fiduciary.'],
                    ['heading' => '2. Security Safeguards & Confidentiality', 'body' => 'Softrenix implements role-based access control, tenant isolation, encrypted password hashing, private storage for payment evidence, and audit logging.'],
                    ['heading' => '3. Incident Notification & Subprocessors', 'body' => 'Softrenix notifies affected restaurants of confirmed security incidents impacting their tenant data without undue delay and maintains a list of authorized hosting/email subprocessors.'],
                    ['heading' => '4. Return & Deletion on Termination', 'body' => 'Upon termination or expiry, restaurants may request structured export of their operational records prior to scheduled deletion, subject to statutory tax and audit retention requirements.'],
                ],
            ],
            [
                'slug' => 'customer-ordering-terms',
                'title' => 'Customer QR Ordering Terms',
                'summary' => 'Guest-facing terms clarifying the restaurant seller relationship, order acceptance, allergens, and table assistance.',
                'sections' => [
                    ['heading' => '1. Restaurant as Seller', 'body' => 'When you scan a table QR code, you are ordering directly from the named restaurant displayed at the top of the menu. TableFlow is the software provider enabling digital ordering and is not the food seller or delivery marketplace.'],
                    ['heading' => '2. Menu Prices, Availability & Allergens', 'body' => 'Menu items, prices, taxes, and availability are set by the restaurant. If you have food allergies or dietary restrictions, inform restaurant staff directly before placing your order.'],
                    ['heading' => '3. Order Confirmation & Cancellations', 'body' => 'Orders are subject to acceptance by the restaurant kitchen. Cancellations or food-related refunds are handled directly by the restaurant according to its house policy.'],
                    ['heading' => '4. Table Assistance & Urgent Alerts', 'body' => 'Using Call Waiter, Request Water, Request Bill, or Urgent Assistance sends a notification to the restaurant\'s on-duty staff only. Urgent Assistance does NOT automatically contact public emergency services (112/ambulance/police).'],
                ],
            ],
            [
                'slug' => 'subscription-policy',
                'title' => 'Subscription & Billing Policy',
                'summary' => 'Transparent annual pricing, first-year setup charges, 14-day free trial rules, and manual UPI verification.',
                'sections' => [
                    ['heading' => '1. Approved Annual Plans (INR, excl. GST)', 'body' => 'Starter: ₹4,999/year + ₹1,500 one-time setup (₹6,499 first year). Professional: ₹7,999/year + ₹2,000 one-time setup (₹9,999 first year). Business: ₹11,999/year + ₹3,000 one-time setup (₹14,999 first year).'],
                    ['heading' => '2. One-Time Setup & Renewals', 'body' => 'The one-time setup and training fee is charged only once during initial subscription activation and is excluded from subsequent annual renewals. No automatic renewal or card debit occurs without explicit authorization.'],
                    ['heading' => '3. 14-Day Free Trial', 'body' => 'New eligible restaurants receive a 14-day Professional-tier trial with no upfront payment or credit card. When the trial expires, existing data is preserved while new orders and menu edits pause until a paid plan is activated.'],
                    ['heading' => '4. Payment Verification & Invoices', 'body' => 'UPI payments use backend-generated amount-based QR codes. Submitting a UTR or screenshot initiates manual bank verification; subscriptions activate only after Softrenix confirms credit. Official invoices are issued upon verification.'],
                ],
            ],
            [
                'slug' => 'refund-policy',
                'title' => 'Cancellation & Refund Policy',
                'summary' => 'Fair review procedures for duplicate payments, incorrect transfers, failed activations, and subscription cancellations.',
                'sections' => [
                    ['heading' => '1. Subscription Cancellation', 'body' => 'You may cancel future renewals at any time; access continues through the end of the already paid annual term. Cancellation does not automatically guarantee a prorated refund for unused months.'],
                    ['heading' => '2. Duplicate & Incorrect Payments', 'body' => 'Verified duplicate payments, overpayments, or failed activations where service was not delivered are eligible for full review and refund after bank reconciliation.'],
                    ['heading' => '3. Setup & Training Charges', 'body' => 'Completed onboarding, setup, and training services may be non-refundable once delivered, to the extent permitted by applicable law.'],
                    ['heading' => '4. Processing Timelines', 'body' => 'Approved refunds are targeted for processing within 7–10 business days back to the original payment source or verified bank account. Statutory consumer rights remain unaffected.'],
                ],
            ],
            [
                'slug' => 'cookie-policy',
                'title' => 'Cookie & Browser Storage Policy',
                'summary' => 'Inventory of essential authentication, cart, theme, and optional preference storage used by TableFlow.',
                'sections' => [
                    ['heading' => '1. Essential Storage (Always Active)', 'body' => 'TableFlow uses strictly necessary browser storage and session cookies for authentication tokens, CSRF protection, theme preference (light/dark), customer QR cart items, and isolated live demo state.'],
                    ['heading' => '2. Optional Analytics & Marketing', 'body' => 'Optional analytics or marketing technologies are disabled by default and load only if you explicitly grant consent via the Cookie Preferences control.'],
                    ['heading' => '3. Managing Consent', 'body' => 'You can accept, reject, or withdraw optional consent at any time using the Cookie Preferences control in the website footer without affecting essential login or ordering functionality.'],
                ],
            ],
            [
                'slug' => 'acceptable-use',
                'title' => 'Acceptable Use Policy',
                'summary' => 'Prohibited security, payment, content, and multi-tenant activities on TableFlow.',
                'sections' => [
                    ['heading' => '1. Prohibited Conduct', 'body' => 'Users must not attempt cross-tenant data access, credential sharing that compromises role accountability, submission of fabricated UTR references or payment screenshots, coupon manipulation, malicious file uploads, spam alerts, or infrastructure attacks.'],
                    ['heading' => '2. Enforcement & Review', 'body' => 'Softrenix may urgently restrict or suspend accounts to prevent active security harm or fraud, with documented audit reasons and an administrative review process.'],
                ],
            ],
            [
                'slug' => 'data-retention',
                'title' => 'Data Retention & Deletion Policy',
                'summary' => 'Retention schedules for tenant records, tax invoices, security logs, and 90-day post-expiry export windows.',
                'sections' => [
                    ['heading' => '1. Active & Expired Subscription Windows', 'body' => 'Expired trial and subscription accounts retain operational data for a proposed 90-day recovery and export window so owners can renew or export records before scheduled archival/deletion.'],
                    ['heading' => '2. Statutory & Tax Preservation', 'body' => 'Subscription invoices, verified payment records, GST records, and security/audit logs are retained for statutory periods required under Indian tax and IT regulations even after account closure.'],
                    ['heading' => '3. Export & Deletion Requests', 'body' => 'Verified restaurant owners may submit data export or account deletion requests through the Legal Centre or Support module, subject to identity verification and legal retention exceptions.'],
                ],
            ],
            [
                'slug' => 'support-policy',
                'title' => 'Support & Service Policy',
                'summary' => 'Support channels, ticket lifecycle, response handling, and realistic availability commitments.',
                'sections' => [
                    ['heading' => '1. Ticket Channels & Statuses', 'body' => 'Restaurants can submit categorized support tickets with attachments from the Support portal. Tickets progress through Open, In Progress, Awaiting Customer, Resolved, and Closed states.'],
                    ['heading' => '2. Support Availability', 'body' => 'Support is provided during Softrenix business hours via the in-app Support portal and configured business email/phone. No unverified 24/7 or guaranteed uptime SLA is claimed unless separately contracted.'],
                ],
            ],
            [
                'slug' => 'security',
                'title' => 'Security & Vulnerability Disclosure',
                'summary' => 'Technical security practices, responsible disclosure channel, and CERT-In aligned incident response commitments.',
                'sections' => [
                    ['heading' => '1. Platform Safeguards', 'body' => 'TableFlow enforces tenant isolation, Sanctum token authentication, role-based permissions, rate-limited auth/public endpoints, server-side price and entitlement checks, and private storage for payment evidence.'],
                    ['heading' => '2. Responsible Disclosure', 'body' => 'Security researchers and users may report potential vulnerabilities to the Security Reporting Contact listed in Business Legal Information. Please avoid testing against live restaurant tenants or disclosing issues publicly before remediation.'],
                    ['heading' => '3. Incident Response & CERT-In Alignment', 'body' => 'Softrenix maintains an internal incident response plan covering identification, containment, log preservation, and reporting within applicable Indian CERT-In timelines. TableFlow does not claim third-party ISO, SOC 2, or PCI-DSS certifications unless independently verified.'],
                ],
            ],
            [
                'slug' => 'grievance',
                'title' => 'Grievance Redressal Policy',
                'summary' => 'Escalation channel for privacy complaints, billing disputes, and statutory grievance redressal.',
                'sections' => [
                    ['heading' => '1. Submitting a Grievance', 'body' => 'Users, restaurant partners, or dining guests with privacy, billing, or content grievances may submit a formal Grievance request through the Legal Centre or contact the designated Grievance Officer listed in Business Legal Information.'],
                    ['heading' => '2. Acknowledgement & Resolution', 'body' => 'Grievances are logged with a tracking record in the compliance console and reviewed by authorized Softrenix personnel in accordance with applicable Indian IT and DPDP timelines.'],
                ],
            ],
        ];
    }
}
