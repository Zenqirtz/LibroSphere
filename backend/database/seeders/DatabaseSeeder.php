<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Seed Users
        User::create([
            'name' => 'Admin LibroSphere',
            'email' => 'admin@librosphere.com',
            'password' => \Illuminate\Support\Facades\Hash::make('password'),
            'role' => 'admin',
            'status' => 'active',
            'member_code' => 'ADM2026001',
        ]);

        User::create([
            'name' => 'Staff LibroSphere',
            'email' => 'staff@librosphere.com',
            'password' => \Illuminate\Support\Facades\Hash::make('password'),
            'role' => 'staff',
            'status' => 'active',
            'member_code' => 'STF2026001',
        ]);

        User::create([
            'name' => 'John Member',
            'email' => 'member@librosphere.com',
            'password' => \Illuminate\Support\Facades\Hash::make('password'),
            'role' => 'member',
            'status' => 'active',
            'member_code' => 'MHS2026001',
            'phone' => '081234567890',
            'address' => 'Gatot Subroto Street No. 12, Jakarta',
        ]);

        // Seed Categories
        $cs = \App\Models\Category::create(['name' => 'Computer Science', 'slug' => 'computer-science', 'description' => 'Programming, system design, databases, AI']);
        $math = \App\Models\Category::create(['name' => 'Mathematics', 'slug' => 'mathematics', 'description' => 'Calculus, linear algebra, statistics']);
        $fiction = \App\Models\Category::create(['name' => 'Fiction', 'slug' => 'fiction', 'description' => 'Novels, stories, sci-fi']);
        
        // Seed Books
        \App\Models\Book::create([
            'category_id' => $cs->id,
            'title' => 'Clean Code',
            'slug' => 'clean-code',
            'author' => 'Robert C. Martin',
            'publisher' => 'Prentice Hall',
            'publish_year' => 2008,
            'isbn' => '9780132350884',
            'quantity' => 10,
            'available_quantity' => 10,
            'shelf_location' => 'A-1',
            'description' => 'A Handbook of Agile Software Craftsmanship.'
        ]);

        \App\Models\Book::create([
            'category_id' => $cs->id,
            'title' => 'The Pragmatic Programmer',
            'slug' => 'the-pragmatic-programmer',
            'author' => 'Andy Hunt & Dave Thomas',
            'publisher' => 'Addison-Wesley',
            'publish_year' => 1999,
            'isbn' => '9780201616224',
            'quantity' => 5,
            'available_quantity' => 5,
            'shelf_location' => 'A-2',
            'description' => 'Your journey to mastery.'
        ]);

        \App\Models\Book::create([
            'category_id' => $cs->id,
            'title' => 'Design Patterns',
            'slug' => 'design-patterns',
            'author' => 'Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides',
            'publisher' => 'Addison-Wesley',
            'publish_year' => 1994,
            'isbn' => '9780201633610',
            'quantity' => 8,
            'available_quantity' => 8,
            'shelf_location' => 'A-3',
            'description' => 'Elements of Reusable Object-Oriented Software.'
        ]);

        \App\Models\Book::create([
            'category_id' => $fiction->id,
            'title' => 'The Hobbit',
            'slug' => 'the-hobbit',
            'author' => 'J.R.R. Tolkien',
            'publisher' => 'George Allen & Unwin',
            'publish_year' => 1937,
            'isbn' => '9780048231888',
            'quantity' => 12,
            'available_quantity' => 12,
            'shelf_location' => 'F-1',
            'description' => 'There and Back Again.'
        ]);

        // Seed default system configurations/settings
        \App\Models\Setting::create(['key' => 'max_books', 'value' => '3', 'type' => 'integer']);
        \App\Models\Setting::create(['key' => 'borrow_duration', 'value' => '14', 'type' => 'integer']);
        \App\Models\Setting::create(['key' => 'fine_rate', 'value' => '1000', 'type' => 'integer']);
        \App\Models\Setting::create(['key' => 'reserve_holding_window', 'value' => '2', 'type' => 'integer']);
    }
}
