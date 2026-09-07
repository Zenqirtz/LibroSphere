"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  FolderTree, Plus, Edit2, Trash2, Check, X, ShieldAlert,
  BookOpen, FileText, ChevronRight
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";

interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  books_count: number;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

export default function AdminCategories() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [editId, setEditId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Alert state
  const [alert, setAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchCategories = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/categories");
      if (res.data.success) {
        setCategories(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch categories", err);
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
      fetchCategories();
    }
  }, [currentUser]);

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setShowForm(false);
    setEditId(null);
    setFormMode("create");
  };

  const handleEditClick = (category: Category) => {
    setFormData({ name: category.name, description: category.description || "" });
    setEditId(category.id);
    setFormMode("edit");
    setShowForm(true);
    setAlert(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAlert(null);

    try {
      if (formMode === "create") {
        const res = await api.post("/categories", formData);
        if (res.data.success) {
          setAlert({ type: "success", text: "Category created successfully!" });
          fetchCategories();
          resetForm();
        }
      } else {
        const res = await api.put(`/categories/${editId}`, formData);
        if (res.data.success) {
          setAlert({ type: "success", text: "Category updated successfully!" });
          fetchCategories();
          resetForm();
        }
      }
    } catch (err: any) {
      setAlert({
        type: "error",
        text: err.response?.data?.message || err.response?.data?.errors?.name?.[0] || "Action failed."
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this category?")) return;
    setAlert(null);

    try {
      const res = await api.delete(`/categories/${id}`);
      if (res.data.success) {
        setAlert({ type: "success", text: res.data.message || "Category deleted successfully!" });
        fetchCategories();
      }
    } catch (err: any) {
      setAlert({
        type: "error",
        text: err.response?.data?.message || "Failed to delete category."
      });
    }
  };

  if (!currentUser) return null;

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderTree className="w-8 h-8 text-indigo-500" />
              Book Categories
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Organize and classify your library inventory catalog tags.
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
              Add Category
            </button>
          )}
        </div>

        {/* Global Feedback Alert */}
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

        {/* Category Creation Form */}
        <AnimatePresence>
          {showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="glass-panel p-6 overflow-hidden border border-indigo-500/10"
            >
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
                {formMode === "create" ? "Add New Category" : "Edit Category"}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                  <div className="space-y-1.5 md:col-span-1">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Category Name</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                      placeholder="e.g., Computer Science"
                    />
                  </div>

                  <div className="space-y-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Description</label>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        placeholder="Brief summary about this classification..."
                      />

                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={isSubmitting}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl font-medium transition-all text-sm active:scale-95 disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          {isSubmitting ? "Saving..." : "Save Tag"}
                        </button>
                        <button
                          type="button"
                          onClick={resetForm}
                          className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-400 px-3 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Categories Grid List */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Organizing categories...</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
            <FolderTree className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No Categories</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              You haven&apos;t defined any categories yet. Create your first database classification tag!
            </p>
          </div>
        ) : (
          <motion.div
            variants={listVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {categories.map((category) => (
              <motion.div
                key={category.id}
                variants={itemVariants}
                className="glass-panel p-5 flex flex-col justify-between hover:shadow-lg transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">{category.name}</h3>
                    <span className="flex-shrink-0 inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 px-2 py-0.5 rounded-full">
                      <BookOpen className="w-3 h-3" />
                      {category.books_count} books
                    </span>
                  </div>
                  
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2rem]">
                    {category.description || "No description provided for this classification."}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/40">
                  <button
                    onClick={() => handleEditClick(category)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                    title="Edit Category"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(category.id)}
                    className="p-1.5 text-slate-500 hover:text-red-600 dark:hover:text-red-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                    title="Delete Category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
