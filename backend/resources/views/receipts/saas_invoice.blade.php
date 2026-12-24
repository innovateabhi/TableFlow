<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  body { font-family: DejaVu Sans, sans-serif; color: #38291F; font-size: 12px; padding: 24px; }
  .header { border-bottom: 2px solid #C77928; padding-bottom: 12px; margin-bottom: 16px; display: flex; align-items: center; gap: 12px; }
  .title { font-size: 20px; font-weight: bold; color: #38291F; }
  .muted { color: #726253; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { padding: 8px; border-bottom: 1px solid #E7DCCD; text-align: left; }
  th { background: #FFF9F0; font-size: 11px; text-transform: uppercase; color: #38291F; }
  .right { text-align: right; }
  .total { font-weight: bold; font-size: 14px; color: #C77928; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="title">TableFlow — Tax Invoice</div>
      <div class="muted">By Softrenix Technologies • https://tableflow.softrenix.com</div>
      @if($invoice->gst_number)
        <div class="muted">Supplier GSTIN: {{ $invoice->gst_number }}</div>
      @endif
    </div>
  </div>

  <table style="margin-top: 0;">
    <tr>
      <td style="border: none; padding: 0;">
        <strong>Billed To:</strong><br>
        {{ $invoice->billing_name }}<br>
        <span class="muted">{{ $invoice->billing_address }}</span>
      </td>
      <td class="right" style="border: none; padding: 0;">
        <strong>Invoice #:</strong> {{ $invoice->invoice_number }}<br>
        <strong>Date:</strong> {{ $invoice->invoice_date }}<br>
        <strong>Status:</strong> {{ strtoupper($invoice->status) }}
      </td>
    </tr>
  </table>

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th class="right">Amount (INR)</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>TableFlow SaaS Subscription ({{ $invoice->subscription?->plan?->name ?? 'Annual Plan' }})</td>
        <td class="right">₹{{ number_format($invoice->subtotal, 2) }}</td>
      </tr>
      <tr>
        <td>GST @ {{ number_format($invoice->gst_rate, 2) }}%</td>
        <td class="right">₹{{ number_format($invoice->gst_amount, 2) }}</td>
      </tr>
      <tr class="total">
        <td>Total Paid</td>
        <td class="right">₹{{ number_format($invoice->total_amount, 2) }}</td>
      </tr>
    </tbody>
  </table>

  <p class="muted" style="margin-top: 24px;">
    This is a system-generated SaaS subscription tax invoice issued by Softrenix Technologies. Separate from restaurant customer dining bills.
  </p>
</body>
</html>
