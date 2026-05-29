<?php

namespace App\Http\Controllers;

use App\Models\Book;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class BookController extends Controller
{
    public function index(Request $request)
    {
        $query = Book::with('category');

        // Instant Fuzzy Search
        if ($request->has('search') && !empty($request->search)) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('title', 'LIKE', "%{$search}%")
                  ->orWhere('author', 'LIKE', "%{$search}%")
                  ->orWhere('isbn', 'LIKE', "%{$search}%")
                  ->orWhere('publisher', 'LIKE', "%{$search}%");
            });
        }

        // Category Filter
        if ($request->has('category') && !empty($request->category)) {
            $query->where('category_id', $request->category);
        }

        $books = $query->latest()->get();

        return response()->json([
            'success' => true,
            'data' => $books
        ]);
    }

    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'category_id' => 'required|exists:categories,id',
            'title' => 'required|string|max:255',
            'author' => 'required|string|max:255',
            'publisher' => 'required|string|max:255',
            'publish_year' => 'required|integer|min:1000|max:' . (date('Y') + 1),
            'isbn' => 'required|string|max:20|unique:books',
            'quantity' => 'required|integer|min:0',
            'shelf_location' => 'required|string|max:50',
            'description' => 'nullable|string',
            'cover_image' => 'nullable|string' // URL or Base64 string for cover
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $book = Book::create(array_merge(
            $validator->validated(),
            [
                'slug' => Str::slug($request->title) . '-' . rand(1000, 9999),
                'available_quantity' => $request->quantity
            ]
        ));

        return response()->json([
            'success' => true,
            'message' => 'Book created successfully',
            'data' => $book
        ], 201);
    }

    public function show($id)
    {
        $book = Book::with('category')->find($id);

        if (!$book) {
            return response()->json([
                'success' => false,
                'message' => 'Book not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $book
        ]);
    }

    public function update(Request $request, $id)
    {
        $book = Book::find($id);

        if (!$book) {
            return response()->json([
                'success' => false,
                'message' => 'Book not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'category_id' => 'required|exists:categories,id',
            'title' => 'required|string|max:255',
            'author' => 'required|string|max:255',
            'publisher' => 'required|string|max:255',
            'publish_year' => 'required|integer|min:1000|max:' . (date('Y') + 1),
            'isbn' => 'required|string|max:20|unique:books,isbn,' . $id,
            'quantity' => 'required|integer|min:0',
            'shelf_location' => 'required|string|max:50',
            'description' => 'nullable|string',
            'cover_image' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        // Calculate new available quantity
        $diff = $request->quantity - $book->quantity;
        $newAvailable = $book->available_quantity + $diff;

        if ($newAvailable < 0) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot reduce quantity below currently borrowed books count.'
            ], 400);
        }

        $book->update(array_merge(
            $validator->validated(),
            [
                'slug' => Str::slug($request->title) . '-' . rand(1000, 9999),
                'available_quantity' => $newAvailable
            ]
        ));

        return response()->json([
            'success' => true,
            'message' => 'Book updated successfully',
            'data' => $book
        ]);
    }

    public function destroy($id)
    {
        $book = Book::find($id);

        if (!$book) {
            return response()->json([
                'success' => false,
                'message' => 'Book not found'
            ], 404);
        }

        // Check if there are active borrowings for this book
        $activeBorrowings = $book->borrowings()->whereIn('status', ['pending', 'borrowed'])->count();
        if ($activeBorrowings > 0) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete book that is currently reserved or borrowed'
            ], 400);
        }

        $book->delete();

        return response()->json([
            'success' => true,
            'message' => 'Book deleted successfully'
        ]);
    }
}
