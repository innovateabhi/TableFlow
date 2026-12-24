<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  body {
    font-family: DejaVu Sans, sans-serif;
    color: #111111;
    margin: 0;
    padding: {{ $format === 'a4' ? '24px' : '10px' }};
    font-size: {{ $format === '58mm' ? '9px' : ($format === '80mm' ? '10px' : '12px') }};
  }
  .center { text-align: center; }
  .right { text-align: right; }
  .bold { font-weight: bold; }
  .muted { color: #555555; }
  .divider { border-top: 1px dashed #999999; margin: 8px 0; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 3px 0; vertical-align: top; }
  .total-row td { font-weight: bold; font-size: {{ $format === 'a4' ? '14px' : '11px' }}; padding-top: 5px; }
</style>
</head>
<body>
  <div class="center">
    <div class="bold" style="font-size: {{ $format === 'a4' ? '18px' : '13px' }};">{{ $restaurant->name }}</div>
    @if($restaurant->address)
      <div class="muted">{{ $restaurant->address }}, {{ $restaurant->city }}</div>
    @endif
    @if($restaurant->phone)
      <div class="muted">Tel: {{ $restaurant->phone }}</div>
    @endif
    @if($restaurant->gstin)
      <div class="muted">GSTIN: {{ $restaurant->gstin }}</div>
    @endif
  </div>

  <div class="divider"></div>

  <table>
    <tr>
      <td><span class="bold">Ref:</span> {{ $reference }}</td>
      <td class="right"><span class="bold">Table:</span> {{ $tableNumber }}</td>
    </tr>
    <tr>
      <td colspan="2" class="muted">{{ $date }}</td>
    </tr>
  </table>

  <div class="divider"></div>

  <table>
    <thead>
      <tr style="border-bottom: 1px solid #cccccc;">
        <th align="left">Item</th>
        <th align="center">Qty</th>
        <th align="right">Amt (₹)</th>
      </tr>
    </thead>
    <tbody>
      @foreach($items as $item)
      <tr>
        <td>
          {{ $item->item_name }}
          @if($item->variant_name)
            <span class="muted">({{ $item->variant_name }})</span>
          @endif
        </td>
        <td align="center">{{ $item->quantity }}</td>
        <td align="right">{{ number_format($item->subtotal, 2) }}</td>
      </tr>
      @endforeach
    </tbody>
  </table>

  <div class="divider"></div>

  <table>
    <tr>
      <td>Subtotal</td>
      <td class="right">₹{{ number_format($subtotal, 2) }}</td>
    </tr>
    @if($discount > 0)
    <tr>
      <td>Discount</td>
      <td class="right">-₹{{ number_format($discount, 2) }}</td>
    </tr>
    @endif
    <tr>
      <td>Tax ({{ number_format($restaurant->tax_percentage, 2) }}%)</td>
      <td class="right">₹{{ number_format($tax, 2) }}</td>
    </tr>
    @if($serviceCharge > 0)
    <tr>
      <td>Service Charge ({{ number_format($restaurant->service_charge_percentage, 2) }}%)</td>
      <td class="right">₹{{ number_format($serviceCharge, 2) }}</td>
    </tr>
    @endif
    <tr class="total-row">
      <td>Grand Total</td>
      <td class="right">₹{{ number_format($total, 2) }}</td>
    </tr>
    <tr>
      <td>Paid</td>
      <td class="right">₹{{ number_format($paid, 2) }}</td>
    </tr>
    <tr>
      <td class="bold">Balance Due</td>
      <td class="right bold">₹{{ number_format($balance, 2) }}</td>
    </tr>
  </table>

  @if(count($payments) > 0)
  <div class="divider"></div>
  <div class="bold" style="margin-bottom: 2px;">Payments:</div>
  @foreach($payments as $p)
    <div class="muted">{{ strtoupper($p->payment_method) }}: ₹{{ number_format($p->amount, 2) }} {{ $p->transaction_ref ? "({$p->transaction_ref})" : '' }}</div>
  @endforeach
  @endif

  <div class="divider"></div>
  <div class="center muted">
    Thank you for dining with us!<br>
    Powered by TableFlow — Softrenix Technologies
  </div>
</body>
</html>
