<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SupportController extends Controller
{
    /**
     * List restaurant support tickets
     */
    public function index(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');

        $tickets = SupportTicket::with(['messages.user'])
            ->where('restaurant_id', $restaurant->id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($tickets);
    }

    /**
     * Create support ticket
     */
    public function store(Request $request): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $validated = $request->validate([
            'subject' => 'required|string|max:191',
            'description' => 'required|string',
            'priority' => 'required|in:low,medium,high,urgent',
        ]);

        $ticketNumber = 'TICK-SRXT-' . now()->format('Ym') . '-' . strtoupper(Str::random(4));

        $ticket = SupportTicket::create([
            'ticket_number' => $ticketNumber,
            'restaurant_id' => $restaurant->id,
            'user_id' => $user->id,
            'subject' => $validated['subject'],
            'description' => $validated['description'],
            'priority' => $validated['priority'],
            'status' => 'open',
        ]);

        SupportTicketMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $user->id,
            'message' => $validated['description'],
            'is_staff_reply' => false,
        ]);

        $ticket->load('messages');

        return response()->json([
            'message' => 'Support ticket created successfully. Our team will review shortly.',
            'ticket' => $ticket,
        ], 201);
    }

    /**
     * Reply to ticket from restaurant user
     */
    public function reply(Request $request, int $id): JsonResponse
    {
        $restaurant = $request->attributes->get('restaurant');
        $user = $request->user();

        $ticket = SupportTicket::where('restaurant_id', $restaurant->id)->findOrFail($id);

        $validated = $request->validate([
            'message' => 'required|string',
        ]);

        SupportTicketMessage::create([
            'support_ticket_id' => $ticket->id,
            'user_id' => $user->id,
            'message' => $validated['message'],
            'is_staff_reply' => false,
        ]);

        $ticket->update(['status' => 'open']);
        $ticket->load('messages');

        return response()->json([
            'message' => 'Reply sent.',
            'ticket' => $ticket,
        ]);
    }
}
