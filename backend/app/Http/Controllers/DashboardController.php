<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\Category;
use App\Models\Borrowing;
use App\Models\Fine;
use App\Models\User;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function stats(Request $request)
    {
        $user = $request->user();

        if ($user->role === 'member') {
            return $this->memberStats($user);
        }

        return $this->adminStats();
    }

    private function adminStats()
    {
        $totalBooks = Book::sum('quantity');
        $totalMembers = User::where('role', 'member')->count();
        $totalBorrowingsToday = Borrowing::where('status', 'borrowed')
            ->whereDate('borrow_date', date('Y-m-d'))
            ->count();
        $totalUnpaidFines = Fine::where('status', 'unpaid')->sum('amount');

        // Top 5 Books
        $topBooks = Book::withCount('borrowings')
            ->orderBy('borrowings_count', 'desc')
            ->limit(5)
            ->get();

        // Recent Activity Logs (last 10)
        $recentActivities = ActivityLog::with('user')
            ->latest()
            ->limit(10)
            ->get()
            ->map(function ($log) {
                return [
                    'action' => $log->action,
                    'detail' => $log->details,
                    'time' => $log->created_at->diffForHumans(),
                    'type' => $this->getActivityType($log->action),
                    'user' => $log->user ? $log->user->name : 'System'
                ];
            });

        // Monthly trends (last 5 months)
        $monthlyTrend = Borrowing::select(
                DB::raw("DATE_FORMAT(borrow_date, '%b') as month"),
                DB::raw("COUNT(*) as borrows")
            )
            ->whereNotNull('borrow_date')
            ->where('borrow_date', '>=', now()->subMonths(5)->startOfMonth())
            ->groupBy('month')
            ->orderBy('borrow_date', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => [
                    'total_books' => $totalBooks,
                    'total_members' => $totalMembers,
                    'borrowings_today' => $totalBorrowingsToday,
                    'unpaid_fines' => $totalUnpaidFines,
                ],
                'top_books' => $topBooks,
                'recent_activity' => $recentActivities,
                'monthly_trend' => $monthlyTrend
            ]
        ]);
    }

    private function memberStats($user)
    {
        $currentBorrowed = Borrowing::where('user_id', $user->id)
            ->where('status', 'borrowed')
            ->count();

        $currentReserved = Borrowing::where('user_id', $user->id)
            ->where('status', 'pending')
            ->count();

        $overdueCount = Borrowing::where('user_id', $user->id)
            ->where('status', 'borrowed')
            ->where('due_date', '<', date('Y-m-d'))
            ->count();

        $unpaidFinesAmount = Fine::whereHas('borrowing', function($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->where('status', 'unpaid')
            ->sum('amount');

        $myBorrowings = Borrowing::with('book')
            ->where('user_id', $user->id)
            ->latest()
            ->limit(5)
            ->get();

        $personalActivities = ActivityLog::where('user_id', $user->id)
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($log) {
                return [
                    'action' => $log->action,
                    'detail' => $log->details,
                    'time' => $log->created_at->diffForHumans()
                ];
            });

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => [
                    'current_borrowed' => $currentBorrowed,
                    'current_reserved' => $currentReserved,
                    'overdue_count' => $overdueCount,
                    'unpaid_fines' => $unpaidFinesAmount,
                ],
                'my_borrowings' => $myBorrowings,
                'recent_activity' => $personalActivities
            ]
        ]);
    }

    private function getActivityType($action)
    {
        $action = strtolower($action);
        if (str_contains($action, 'reserve')) return 'borrow';
        if (str_contains($action, 'borrow')) return 'borrow';
        if (str_contains($action, 'return')) return 'return';
        if (str_contains($action, 'fine')) return 'fine';
        if (str_contains($action, 'register')) return 'member';
        return 'book';
    }
}
