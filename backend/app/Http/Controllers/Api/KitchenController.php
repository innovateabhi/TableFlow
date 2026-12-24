<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KitchenTicket;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class KitchenController extends Controller
{
    /**
     * List active tickets for Kitchen Display System (KDS)
     */
    public function tickets(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $tickets = KitchenTicket::with([
            'order.table.area',
            'order.items.addons',
        ])
            ->where('restaurant_id', $restaurant->id)
            ->whereIn('status', ['new', 'preparing', 'ready'])
            ->orderBy('created_at', 'asc')
            ->get();

        // Calculate elapsed minutes for visual alert thresholds (> 15m warning, > 25m urgent)
        $formatted = $tickets->map(function ($ticket) {
            $created = Carbon::parse($ticket->created_at);
            $elapsedMinutes = (int) $created->diffInMinutes(now());

            return [
                'id' => $ticket->id,
                'ticket_number' => $ticket->ticket_number,
                'status' => $ticket->status,
                'started_at' => $ticket->started_at,
                'ready_at' => $ticket->ready_at,
                'created_at' => $ticket->created_at,
                'elapsed_minutes' => $elapsedMinutes,
                'order' => [
                    'id' => $ticket->order->id,
                    'order_number' => $ticket->order->order_number,
                    'notes' => $ticket->order->notes,
                    'table_number' => $ticket->order->table ? $ticket->order->table->table_number : 'Takeaway',
                    'area_name' => $ticket->order->table && $ticket->order->table->area ? $ticket->order->table->area->name : 'Dining',
                    'items' => $ticket->order->items->map(function ($item) {
                        return [
                            'id' => $item->id,
                            'name' => $item->item_name,
                            'quantity' => $item->quantity,
                            'variant' => $item->variant_name,
                            'notes' => $item->notes,
                            'kitchen_status' => $item->kitchen_status ?? 'pending',
                            'kitchen_station' => $item->kitchen_station ?? 'Main Kitchen',
                            'addons' => $item->addons->pluck('addon_name')->toArray(),
                        ];
                    }),
                ],
            ];
        });

        return response()->json([
            'tickets' => $formatted,
            'counts' => [
                'new' => $tickets->where('status', 'new')->count(),
                'preparing' => $tickets->where('status', 'preparing')->count(),
                'ready' => $tickets->where('status', 'ready')->count(),
            ],
        ]);
    }

    /**
     * Update ticket state: new -> preparing -> ready -> completed
     */
    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'status' => 'required|in:new,preparing,ready,completed',
        ]);

        $ticket = KitchenTicket::with('order')
            ->where('restaurant_id', $restaurant->id)
            ->findOrFail($id);

        $newStatus = $validated['status'];
        $order = $ticket->order;

        DB::transaction(function () use ($ticket, $order, $newStatus, $user) {
            $previousOrderStatus = $order->fulfillment_status;
            $updateData = ['status' => $newStatus];

            if ($newStatus === 'preparing' && !$ticket->started_at) {
                $updateData['started_at'] = now();
                $order->update(['fulfillment_status' => 'preparing']);
            } elseif ($newStatus === 'ready' && !$ticket->ready_at) {
                $updateData['ready_at'] = now();
                $order->update(['fulfillment_status' => 'ready']);
            } elseif ($newStatus === 'completed' && !$ticket->completed_at) {
                $updateData['completed_at'] = now();
            }

            $ticket->update($updateData);
            $newOrderStatus = $order->fresh()->fulfillment_status;

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'previous_status' => $previousOrderStatus,
                'new_status' => $newOrderStatus,
                'changed_by' => $user->id,
                'notes' => "Kitchen ticket {$ticket->ticket_number} moved to {$newStatus}.",
                'created_at' => now(),
            ]);
        });

        return response()->json([
            'message' => "Ticket {$ticket->ticket_number} updated to {$newStatus}.",
            'ticket' => $ticket,
        ]);
    }

    /**
     * Item-level kitchen preparation status update
     */
    public function updateItemStatus(Request $request, int $itemId): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $validated = $request->validate([
            'kitchen_status' => 'required|in:pending,preparing,ready,served',
        ]);

        $item = OrderItem::whereHas('order', function ($q) use ($restaurant) {
            $q->where('restaurant_id', $restaurant->id);
        })->findOrFail($itemId);

        $item->update(['kitchen_status' => $validated['kitchen_status']]);

        return response()->json([
            'message' => "Item '{$item->item_name}' marked as {$validated['kitchen_status']}.",
            'item' => $item,
        ]);
    }
}
