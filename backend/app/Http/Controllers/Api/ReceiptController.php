<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\RestaurantPayment;
use App\Models\TableSession;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Str;

class ReceiptController extends Controller
{
    private function buildPdfResponse(array $viewData, string $format, string $filename): Response
    {
        $pdf = Pdf::loadView('receipts.bill', $viewData);

        if ($format === '58mm') {
            $pdf->setPaper([0, 0, 164.41, 600], 'portrait');
        } elseif ($format === '80mm') {
            $pdf->setPaper([0, 0, 226.77, 680], 'portrait');
        } else {
            $pdf->setPaper('a4', 'portrait');
        }

        return $pdf->download($filename);
    }

    public function orderReceipt(Request $request, int $orderId): Response
    {
        $restaurant = $request->attributes->get('restaurant');
        $format = in_array($request->get('format'), ['58mm', '80mm', 'a4'], true)
            ? $request->get('format')
            : '80mm';

        $order = Order::with(['items.addons', 'table', 'payments'])
            ->where('restaurant_id', $restaurant->id)
            ->findOrFail($orderId);

        if (!$order->receipt_token) {
            $order->update(['receipt_token' => Str::random(32)]);
        }

        $paid = (float) $order->payments->where('status', 'completed')->sum('amount');

        return $this->buildPdfResponse([
            'restaurant' => $restaurant,
            'tableNumber' => $order->table?->table_number ?? 'Walk-in',
            'reference' => $order->order_number,
            'date' => $order->created_at->timezone($restaurant->timezone ?? 'Asia/Kolkata')->format('d M Y, h:i A'),
            'items' => $order->items,
            'subtotal' => $order->subtotal,
            'discount' => $order->discount_amount ?? 0,
            'tax' => $order->tax_amount,
            'serviceCharge' => $order->service_charge,
            'total' => $order->total_amount,
            'paid' => $paid,
            'balance' => max(0, round($order->total_amount - $paid, 2)),
            'payments' => $order->payments->where('status', 'completed'),
            'format' => $format,
        ], $format, "receipt-{$order->order_number}.pdf");
    }

    public function sessionReceipt(Request $request, int $sessionId): Response
    {
        $restaurant = $request->attributes->get('restaurant');
        $format = in_array($request->get('format'), ['58mm', '80mm', 'a4'], true)
            ? $request->get('format')
            : '80mm';

        $session = TableSession::with(['table', 'orders' => function ($q) {
            $q->where('fulfillment_status', '!=', 'cancelled')->with(['items.addons', 'payments']);
        }])
            ->where('restaurant_id', $restaurant->id)
            ->findOrFail($sessionId);

        $allItems = $session->orders->flatMap->items;
        $subtotal = (float) $session->orders->sum('subtotal');
        $discount = (float) $session->orders->sum('discount_amount');
        $tax = (float) $session->orders->sum('tax_amount');
        $serviceCharge = (float) $session->orders->sum('service_charge');
        $total = (float) $session->orders->sum('total_amount');
        $payments = RestaurantPayment::where('table_session_id', $session->id)->where('status', 'completed')->get();
        $paid = (float) $payments->sum('amount');

        return $this->buildPdfResponse([
            'restaurant' => $restaurant,
            'tableNumber' => $session->table?->table_number ?? 'Dining',
            'reference' => $session->session_code,
            'date' => now()->timezone($restaurant->timezone ?? 'Asia/Kolkata')->format('d M Y, h:i A'),
            'items' => $allItems,
            'subtotal' => $subtotal,
            'discount' => $discount,
            'tax' => $tax,
            'serviceCharge' => $serviceCharge,
            'total' => $total,
            'paid' => $paid,
            'balance' => max(0, round($total - $paid, 2)),
            'payments' => $payments,
            'format' => $format,
        ], $format, "bill-{$session->session_code}.pdf");
    }

    public function publicOrderReceipt(Request $request, string $receiptToken): Response
    {
        $order = Order::with(['restaurant', 'items.addons', 'table', 'payments'])
            ->where('receipt_token', $receiptToken)
            ->firstOrFail();

        $restaurant = $order->restaurant;
        $format = in_array($request->get('format'), ['58mm', '80mm', 'a4'], true)
            ? $request->get('format')
            : '80mm';
        $paid = (float) $order->payments->where('status', 'completed')->sum('amount');

        return $this->buildPdfResponse([
            'restaurant' => $restaurant,
            'tableNumber' => $order->table?->table_number ?? 'Dining',
            'reference' => $order->order_number,
            'date' => $order->created_at->timezone($restaurant->timezone ?? 'Asia/Kolkata')->format('d M Y, h:i A'),
            'items' => $order->items,
            'subtotal' => $order->subtotal,
            'discount' => $order->discount_amount ?? 0,
            'tax' => $order->tax_amount,
            'serviceCharge' => $order->service_charge,
            'total' => $order->total_amount,
            'paid' => $paid,
            'balance' => max(0, round($order->total_amount - $paid, 2)),
            'payments' => $order->payments->where('status', 'completed'),
            'format' => $format,
        ], $format, "receipt-{$order->order_number}.pdf");
    }
}
