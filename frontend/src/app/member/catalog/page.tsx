"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Search, BookOpen, Clock, AlertCircle, Bookmark, CheckCircle2, 
  MapPin, Hash, BookMarked, Tag, Filter, X
} from "lucide-react";
import { useEffect, useState, useTransition, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import api from "@/utils/api";

interface Category {
  id: number;
  name: string;
  slug: string;
}

interface Book {
  id: number;
  category_id: number;
  title: string;
  author: string;
  publisher: string;
  publish_year: number;
  isbn: string;
  quantity: number;
  available_quantity: number;
  shelf_location: string;
  description: string | null;
  cover_image: string | null;
  category?: Category;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.95, y: 15 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } }
};

function CatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialSearch = searchParams.get("search") || "";
  
  const [user, setUser] = useState<any>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [isLoading, setIsLoading] = useState(true);
  
  // Reservation States
  const [actionBookId, setActionBookId] = useState<number | null>(null);
  const [alertMessage, setAlertMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("librosphere_token");
    const storedUser = localStorage.getItem("librosphere_user");
    
    if (!token || !storedUser) {
      const currentPath = window.location.pathname + window.location.search;
      router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
      return;
    }
    setUser(JSON.parse(storedUser));

    // Fetch categories & books
    const initData = async () => {
      try {
        const [catRes, bookRes] = await Promise.all([
          api.get("/categories"),
          api.get(`/books?search=${encodeURIComponent(initialSearch)}`)
        ]);

        if (catRes.data.success) setCategories(catRes.data.data);
        if (bookRes.data.success) setBooks(bookRes.data.data);
      } catch (err) {
        console.error("Failed to load catalog data", err);
      } finally {
        setIsLoading(false);
      }
    };

    initData();
  }, [router, initialSearch]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAlertMessage(null);
    try {
      const url = `/books?search=${encodeURIComponent(searchQuery)}${selectedCategory ? `&category=${selectedCategory}` : ""}`;
      const res = await api.get(url);
      if (res.data.success) {
        setBooks(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCategorySelect = async (catId: string) => {
    setSelectedCategory(catId);
    setIsLoading(true);
    setAlertMessage(null);
    try {
      const url = `/books?search=${encodeURIComponent(searchQuery)}${catId ? `&category=${catId}` : ""}`;
      const res = await api.get(url);
      if (res.data.success) {
        setBooks(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReserve = async (bookId: number) => {
    setActionBookId(bookId);
    setAlertMessage(null);
    try {
      const res = await api.post("/circulation/reserve", { book_id: bookId });
      if (res.data.success) {
        setAlertMessage({
          type: "success",
          text: res.data.message || "Book reserved successfully! Collect it in 2 days."
        });
        
        // Update local books stock
        setBooks(prev => prev.map(book => {
          if (book.id === bookId) {
            return { ...book, available_quantity: book.available_quantity - 1 };
          }
          return book;
        }));
      }
    } catch (err: any) {
      setAlertMessage({
        type: "error",
        text: err.response?.data?.message || "Failed to make reservation."
      });
    } finally {
      setActionBookId(null);
    }
  };

  if (!user) return null;

  return (
    <DashboardLayout role="member" userName={user.name}>
      <div className="space-y-6">
        {/* Header Title */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-indigo-500" />
            Library Catalog
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Search our physical catalog and place immediate reservations online.
          </p>
        </div>

        {/* Global Alerts */}
        <AnimatePresence>
          {alertMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 rounded-xl border flex items-start gap-3 relative shadow-md ${
                alertMessage.type === "success" 
                  ? "bg-emerald-100 dark:bg-emerald-950/30 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                  : "bg-red-100 dark:bg-red-950/30 border-red-500/20 text-red-800 dark:text-red-300"
              }`}
            >
              {alertMessage.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
              )}
              <div className="flex-1 text-sm font-medium">
                {alertMessage.text}
              </div>
              <button 
                onClick={() => setAlertMessage(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search and Category Filters Panel */}
        <div className="glass-panel p-5 flex flex-col md:flex-row gap-4 items-center">
          <form onSubmit={handleSearch} className="relative w-full md:flex-1">
            <input
              type="text"
              placeholder="Search by title, author, publisher, ISBN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all dark:text-white"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          {/* Category Dropdown */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <Filter className="w-4 h-4 text-slate-500" />
            <select
              value={selectedCategory}
              onChange={(e) => handleCategorySelect(e.target.value)}
              className="w-full md:w-48 px-3 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Book Grid */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Searching the stacks...</p>
          </div>
        ) : books.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
            <BookMarked className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No Books Found</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              We couldn&apos;t find any books matching your search filters. Try adjusting your query or category selector.
            </p>
          </div>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
          >
            {books.map((book) => {
              const outOfStock = book.available_quantity <= 0;
              return (
                <motion.div
                  key={book.id}
                  variants={cardVariants}
                  whileHover={{ y: -4 }}
                  className="glass-panel p-5 flex flex-col justify-between hover:shadow-xl hover:border-indigo-500/20 transition-all border border-transparent"
                >
                  <div className="space-y-4">
                    {/* Header: Book emoji + Availability tag */}
                    <div className="flex items-start justify-between">
                      <span className="text-4xl p-2 bg-indigo-50 dark:bg-indigo-950/30 rounded-2xl">📘</span>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                        outOfStock 
                          ? "bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400" 
                          : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400"
                      }`}>
                        {outOfStock ? "Out of Stock" : `${book.available_quantity} available`}
                      </span>
                    </div>

                    {/* Book Metadata */}
                    <div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-950/30 px-2 py-0.5 rounded-md mb-2">
                        <Tag className="w-3 h-3" />
                        {book.category?.name || "Uncategorized"}
                      </span>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white line-clamp-1">{book.title}</h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">by {book.author}</p>
                    </div>

                    {/* Description */}
                    {book.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {book.description}
                      </p>
                    )}

                    {/* Meta tags */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-[11px] text-slate-400">
                      <div className="flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-500" />
                        <span>Shelf: {book.shelf_location}</span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        <Hash className="w-3.5 h-3.5 text-slate-500" />
                        <span>ISBN: {book.isbn}</span>
                      </div>
                    </div>
                  </div>

                  {/* Reserve button */}
                  <div className="mt-5">
                    <button
                      onClick={() => handleReserve(book.id)}
                      disabled={outOfStock || actionBookId === book.id}
                      className={`w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all text-sm transform active:scale-98 ${
                        outOfStock 
                          ? "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed" 
                          : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-500/20"
                      }`}
                    >
                      {actionBookId === book.id ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <>
                          <Bookmark className="w-4 h-4" />
                          Reserve This Book
                        </>
                      )}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default function MemberCatalog() {
  return (
    <Suspense fallback={
      <DashboardLayout role="member">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-10 h-10 border-4 border-indigo-500/20 border-t-indigo-600 rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    }>
      <CatalogContent />
    </Suspense>
  );
}
