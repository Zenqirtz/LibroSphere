<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\Borrowing;
use App\Models\Fine;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;

class CirculationController extends Controller
{
    // 1. Member: Reserve a Book
    public function reserve(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'book_id' => 'required|exists:books,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $book = Book::find($request->book_id);
        $user = $request->user();

        // Check if member already has a pending or borrowed copy of this book
        $existing = Borrowing::where('user_id', $user->id)
            ->where('book_id', $book->id)
            ->whereIn('status', ['pending', 'borrowed', 'overdue'])
            ->first();

        if ($existing) {
            return response()->json([
                'success' => false,
                'message' => 'You already have an active reservation or borrowing for this book.'
            ], 400);
        }

        // Check user borrowing limits against settings
        $maxBooks = intval(\App\Models\Setting::where('key', 'max_books')->value('value') ?? 3);
        $activeBorrowingsCount = Borrowing::where('user_id', $user->id)
            ->whereIn('status', ['pending', 'borrowed', 'overdue'])
            ->count();

        if ($activeBorrowingsCount >= $maxBooks) {
            return response()->json([
                'success' => false,
                'message' => "You have reached your borrowing limit of {$maxBooks} books."
            ], 400);
        }

        // Check availability
        if ($book->available_quantity <= 0) {
            return response()->json([
                'success' => false,
                'message' => 'This book is currently out of stock.'
            ], 400);
        }

        // Load reserve holding window from settings
        $reserveHoldingWindow = intval(\App\Models\Setting::where('key', 'reserve_holding_window')->value('value') ?? 2);

        // Create Borrowing in pending status
        $borrowing = Borrowing::create([
            'user_id' => $user->id,
            'book_id' => $book->id,
            'due_date' => Carbon::now()->addDays($reserveHoldingWindow)->toDateString(),
            'status' => 'pending',
        ]);

        // Decrease stock
        $book->decrement('available_quantity');

        // Log Activity
        ActivityLog::create([
            'user_id' => $user->id,
            'action' => 'Book Reserved',
            'details' => "Reserved \"{$book->title}\"",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => "Book reserved successfully. Please collect it within {$reserveHoldingWindow} days.",
            'data' => $borrowing->load('book')
        ], 201);
    }

    // 2. Staff/Admin: Approve Borrowing
    public function approveBorrow(Request $request, $id)
    {
        $borrowing = Borrowing::find($id);

        if (!$borrowing) {
            return response()->json(['success' => false, 'message' => 'Circulation record not found.'], 404);
        }

        if ($borrowing->status !== 'pending') {
            return response()->json(['success' => false, 'message' => 'Only pending reservations can be approved.'], 400);
        }

        $staff = $request->user();
        $borrowDuration = intval(\App\Models\Setting::where('key', 'borrow_duration')->value('value') ?? 14);

        $borrowing->update([
            'status' => 'borrowed',
            'borrow_date' => Carbon::now()->toDateString(),
            'due_date' => Carbon::now()->addDays($borrowDuration)->toDateString(), // dynamic borrowing duration
            'borrowed_by_staff_id' => $staff->id,
        ]);

        // Log Activity
        ActivityLog::create([
            'user_id' => $staff->id,
            'action' => 'Borrowing Approved',
            'details' => "Approved borrowing ID {$borrowing->id} for user ID {$borrowing->user_id}",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Borrowing approved successfully.',
            'data' => $borrowing->load('book', 'user')
        ]);
    }

    // 3. Staff/Admin: Return Book
    public function returnBook(Request $request, $id)
    {
        $borrowing = Borrowing::find($id);

        if (!$borrowing) {
            return response()->json(['success' => false, 'message' => 'Circulation record not found.'], 404);
        }

        if ($borrowing->status !== 'borrowed') {
            return response()->json(['success' => false, 'message' => 'Only borrowed books can be returned.'], 400);
        }

        $staff = $request->user();
        $today = Carbon::now();
        $dueDate = Carbon::parse($borrowing->due_date);

        $borrowing->update([
            'status' => 'returned',
            'return_date' => $today->toDateString(),
            'returned_by_staff_id' => $staff->id,
        ]);

        // Increase available stock
        $book = $borrowing->book;
        $book->increment('available_quantity');

        // Check if overdue
        $fineAmount = 0;
        $fineRate = intval(\App\Models\Setting::where('key', 'fine_rate')->value('value') ?? 1000);
        if ($today->gt($dueDate)) {
            $daysOverdue = $today->diffInDays($dueDate);
            $fineAmount = $daysOverdue * $fineRate; // dynamic per day fine rate

            Fine::create([
                'borrowing_id' => $borrowing->id,
                'amount' => $fineAmount,
                'status' => 'unpaid'
            ]);
        }

        // Log Activity
        ActivityLog::create([
            'user_id' => $staff->id,
            'action' => 'Book Returned',
            'details' => "Returned \"{$book->title}\". Fine amount: Rp " . number_format($fineAmount, 0, ',', '.'),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Book returned successfully.' . ($fineAmount > 0 ? " Member has a fine of Rp " . number_format($fineAmount, 0, ',', '.') : ''),
            'data' => [
                'borrowing' => $borrowing->load('book', 'user'),
                'fine_amount' => $fineAmount
            ]
        ]);
    }

    // 4. Staff/Admin: Pay Fine
    public function payFine(Request $request, $id)
    {
        $fine = Fine::find($id);

        if (!$fine) {
            return response()->json(['success' => false, 'message' => 'Fine record not found.'], 404);
        }

        if ($fine->status === 'paid') {
            return response()->json(['success' => false, 'message' => 'Fine is already paid.'], 400);
        }

        $staff = $request->user();

        $fine->update([
            'status' => 'paid',
            'paid_at' => Carbon::now()
        ]);

        // Log Activity
        ActivityLog::create([
            'user_id' => $staff->id,
            'action' => 'Fine Paid',
            'details' => "Marked fine ID {$fine->id} (amount Rp {$fine->amount}) as paid",
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Fine paid successfully.',
            'data' => $fine
        ]);
    }

    // 5. Get current active borrowings / reservations
    public function activeCirculation(Request $request)
    {
        $user = $request->user();
        $query = Borrowing::with(['book', 'user', 'fine']);

        if ($user->role === 'member') {
            $query->where('user_id', $user->id);
        }

        $records = $query->whereIn('status', ['pending', 'borrowed'])->latest()->get();

        return response()->json([
            'success' => true,
            'data' => $records
        ]);
    }

    // 6. Get finished circulation history
    public function circulationHistory(Request $request)
    {
        $user = $request->user();
        $query = Borrowing::with(['book', 'user', 'fine']);

        if ($user->role === 'member') {
            $query->where('user_id', $user->id);
        }

        $records = $query->whereIn('status', ['returned', 'lost'])->latest()->get();

        return response()->json([
            'success' => true,
            'data' => $records
        ]);
    }

    // 7. Get all fines list
    public function listFines(Request $request)
    {
        $user = $request->user();
        $query = Fine::with(['borrowing.book', 'borrowing.user']);

        if ($user->role === 'member') {
            $query->whereHas('borrowing', function($q) use ($user) {
                $q->where('user_id', $user->id);
            });
        }

        $fines = $query->latest()->get();

        return response()->json([
            'success' => true,
            'data' => $fines
        ]);
    }
}
