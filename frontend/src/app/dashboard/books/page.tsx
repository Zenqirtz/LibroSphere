"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BookOpen, Plus, Edit2, Trash2, Search, Check, X, ShieldAlert,
  MapPin, Hash, Bookmark, Tag, Archive, BookMarked
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";

interface Category {
  id: number;
  name: string;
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

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

export default function AdminBooks() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  // Form Panel
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    category_id: "",
    title: "",
    author: "",
    publisher: "",
    publish_year: new Date().getFullYear(),
    isbn: "",
    quantity: 1,
    shelf_location: "",
    description: "",
    cover_image: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Alert State
  const [alert, setAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchBooksAndCategories = async () => {
    setIsLoading(true);
    try {
      const catUrl = "/categories";
      const bookUrl = `/books?search=${encodeURIComponent(searchQuery)}${selectedCategory ? `&category=${selectedCategory}` : ""}`;
      
      const [catRes, bookRes] = await Promise.all([
        api.get(catUrl),
        api.get(bookUrl)
      ]);

      if (catRes.data.success) setCategories(catRes.data.data);
      if (bookRes.data.success) setBooks(bookRes.data.data);
    } catch (err) {
      console.error("Failed to load inventory data", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem("librosphere_token");
    const storedUser = localStorage.getItem("librosphere_user");
    
    if (!token || !storedUser) {
      router.push("/login");
      return;
    }

    const parsedUser = JSON.parse(storedUser);
    if (parsedUser.role !== "admin" && parsedUser.role !== "staff") {
      router.push("/member");
      return;
    }

    setCurrentUser(parsedUser);
  }, [router]);

  useEffect(() => {
    if (currentUser) {
      fetchBooksAndCategories();
    }
  }, [currentUser, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchBooksAndCategories();
  };

  const resetForm = () => {
    setFormData({
      category_id: "",
      title: "",
      author: "",
      publisher: "",
      publish_year: new Date().getFullYear(),
      isbn: "",
      quantity: 1,
      shelf_location: "",
      description: "",
      cover_image: ""
    });
    setEditId(null);
    setShowForm(false);
  };

  const handleEditClick = (book: Book) => {
    setFormData({
      category_id: book.category_id.toString(),
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      publish_year: book.publish_year,
      isbn: book.isbn,
      quantity: book.quantity,
      shelf_location: book.shelf_location,
      description: book.description || "",
      cover_image: book.cover_image || ""
    });
    setEditId(book.id);
    setFormMode("edit");
    setShowForm(true);
    setAlert(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAlert(null);

    const payload = {
      ...formData,
      category_id: parseInt(formData.category_id),
      quantity: parseInt(formData.quantity.toString()),
      publish_year: parseInt(formData.publish_year.toString())
    };

    try {
      if (formMode === "create") {
        const res = await api.post("/books", payload);
        if (res.data.success) {
          setAlert({ type: "success", text: "Book created and logged successfully!" });
          fetchBooksAndCategories();
          resetForm();
        }
      } else {
        const res = await api.put(`/books/${editId}`, payload);
        if (res.data.success) {
          setAlert({ type: "success", text: "Book details updated successfully!" });
          fetchBooksAndCategories();
          resetForm();
        }
      }
    } catch (err: any) {
      setAlert({
        type: "error",
        text: err.response?.data?.message || err.response?.data?.errors?.isbn?.[0] || "Failed to save book data."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this book? This action is irreversible.")) return;
    setAlert(null);

    try {
      const res = await api.delete(`/books/${id}`);
      if (res.data.success) {
        setAlert({ type: "success", text: res.data.message || "Book deleted from catalogue." });
        fetchBooksAndCategories();
      }
    } catch (err: any) {
      setAlert({
        type: "error",
        text: err.response?.data?.message || "Cannot delete book while there are active reservations or loans."
      });
    }
  };

  if (!currentUser) return null;

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <div className="space-y-6">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-8 h-8 text-indigo-500" />
              Books Catalog
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Add new volumes, edit titles, manage shelving, and update catalogue quantities.
            </p>
          </div>

          {!showForm && (
            <button
              onClick={() => {
                setFormMode("create");
                setShowForm(true);
                setAlert(null);
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-medium shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-2 self-start sm:self-auto active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add New Book
            </button>
          )}
        </div>

        {/* Action Alert Banner */}
        <AnimatePresence>
          {alert && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 shadow-md ${
                alert.type === "success" 
                  ? "bg-emerald-100 dark:bg-emerald-950/30 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                  : "bg-red-100 dark:bg-red-950/30 border-red-500/20 text-red-800 dark:text-red-300"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {alert.type === "success" ? <Check className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                {alert.text}
              </div>
              <button onClick={() => setAlert(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Expandable Form Panel */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="glass-panel p-6 border border-indigo-500/10 overflow-hidden"
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {formMode === "create" ? "Add Book to Catalogue" : "Update Book Details"}
                </h2>
                <button onClick={resetForm} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Title */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Book Title *</label>
                    <input
                      type="text" required
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="Clean Code"
                    />
                  </div>

                  {/* Author */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Author *</label>
                    <input
                      type="text" required
                      value={formData.author}
                      onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="Robert C. Martin"
                    />
                  </div>

                  {/* Category Selection */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Category Classification *</label>
                    <select
                      required
                      value={formData.category_id}
                      onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Publisher */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Publisher *</label>
                    <input
                      type="text" required
                      value={formData.publisher}
                      onChange={(e) => setFormData({ ...formData, publisher: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="Prentice Hall"
                    />
                  </div>

                  {/* Publish Year */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Publish Year *</label>
                    <input
                      type="number" required
                      value={formData.publish_year}
                      onChange={(e) => setFormData({ ...formData, publish_year: parseInt(e.target.value) || 2026 })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="2008"
                    />
                  </div>

                  {/* ISBN */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">ISBN Code *</label>
                    <input
                      type="text" required
                      value={formData.isbn}
                      onChange={(e) => setFormData({ ...formData, isbn: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="978-0132350884"
                    />
                  </div>

                  {/* Total Quantity */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Stock Quantity *</label>
                    <input
                      type="number" required min={0}
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="5"
                    />
                  </div>

                  {/* Shelf Location */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Shelf Location *</label>
                    <input
                      type="text" required
                      value={formData.shelf_location}
                      onChange={(e) => setFormData({ ...formData, shelf_location: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="Rak A-12"
                    />
                  </div>

                  {/* Cover Image (Mock URL) */}
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Cover Image URL (Optional)</label>
                    <input
                      type="text"
                      value={formData.cover_image}
                      onChange={(e) => setFormData({ ...formData, cover_image: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="https://example.com/cover.jpg"
                    />
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Book Description (Synopsis)</label>
                  <textarea
                    rows={3}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm resize-none"
                    placeholder="Provide a short synopsis about the topic..."
                  />
                </div>

                {/* Submit Actions */}
                <div className="flex items-center gap-3 justify-end pt-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-1.5 active:scale-95 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {isSubmitting ? "Saving..." : formMode === "create" ? "Add to Shelf" : "Save Changes"}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-400 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filters Panel */}
        <div className="glass-panel p-5 flex flex-col md:flex-row gap-4 items-center">
          <form onSubmit={handleSearchSubmit} className="relative w-full md:flex-1">
            <input
              type="text"
              placeholder="Search catalog by title, author, publisher, ISBN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all dark:text-white"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          {/* Category Classification Dropdown */}
          <div className="flex items-center gap-2 w-full md:w-auto">
            <Tag className="w-4 h-4 text-slate-500" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full md:w-48 px-3 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Books List Grid / Table */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Loading book inventory...</p>
          </div>
        ) : books.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
            <BookMarked className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No Books Registered</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              Your library is currently empty. Add a new book using the button at the top right corner.
            </p>
          </div>
        ) : (
          <motion.div
            variants={listVariants}
            initial="hidden"
            animate="visible"
            className="glass-panel overflow-hidden border border-slate-200 dark:border-slate-800"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <th className="p-4">Book Details</th>
                    <th className="p-4">Publisher / Year</th>
                    <th className="p-4">Stock Levels</th>
                    <th className="p-4">Shelving</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {books.map((book) => {
                    const lowStock = book.available_quantity <= 1;
                    return (
                      <motion.tr 
                        key={book.id} 
                        variants={itemVariants}
                        className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <span className="text-3xl p-1 bg-indigo-50 dark:bg-indigo-950/20 rounded-xl">📘</span>
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white">{book.title}</div>
                              <div className="text-xs text-slate-400">by {book.author}</div>
                              <span className="inline-block text-[9px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 px-1.5 py-0.5 rounded mt-1.5">
                                {book.category?.name || "Uncategorized"}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300 space-y-1">
                          <div className="text-sm font-medium">{book.publisher}</div>
                          <div className="text-xs text-slate-400">Published: {book.publish_year}</div>
                        </td>
                        <td className="p-4 space-y-1">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {book.available_quantity} / {book.quantity} <span className="text-xs font-normal text-slate-400">avail</span>
                          </div>
                          
                          <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full ${lowStock ? "bg-amber-500" : "bg-indigo-600"}`} 
                              style={{ width: `${(book.available_quantity / book.quantity) * 100}%` }}
                            />
                          </div>
                        </td>
                        <td className="p-4 space-y-1 text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-1 text-xs">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{book.shelf_location}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                            <Hash className="w-3.5 h-3.5 text-slate-400" />
                            <span>{book.isbn}</span>
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => handleEditClick(book)}
                              className="p-2 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                              title="Edit Book Details"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(book.id)}
                              className="p-2 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                              title="Delete Book"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
