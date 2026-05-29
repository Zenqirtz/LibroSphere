<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Borrowing extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'book_id',
        'borrowed_by_staff_id',
        'returned_by_staff_id',
        'borrow_date',
        'due_date',
        'return_date',
        'status',
    ];

    protected $casts = [
        'borrow_date' => 'date',
        'due_date' => 'date',
        'return_date' => 'date',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function book()
    {
        return $this->belongsTo(Book::class);
    }

    public function borrowedByStaff()
    {
        return $this->belongsTo(User::class, 'borrowed_by_staff_id');
    }

    public function returnedByStaff()
    {
        return $this->belongsTo(User::class, 'returned_by_staff_id');
    }

    public function fine()
    {
        return $this->hasOne(Fine::class);
    }
}
