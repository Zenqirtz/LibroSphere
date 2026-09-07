"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  DollarSign, CheckCircle2, AlertCircle, Search, Filter, 
  X, Check, ShieldAlert, User, BookOpen, Calendar
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";

interface UserRecord {
  name: string;
  member_code: string;
}

interface BookRecord {
  title: string;
  author: string;
}

interface BorrowingRecord {
  id: number;
  book: BookRecord;
  user: UserRecord;
  borrow_date: string;
  due_date: string;
  return_date: string;
}

interface Fine {
  id: number;
  borrowing_id: number;
  amount: number;
  status: "unpaid" | "paid";
  paid_at: string | null;
  borrowing: BorrowingRecord;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } }
};

export default function AdminFines() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [fines, setFines] = useState<Fine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Action status
  const [actionId, setActionId] = useState<number | null>(null);
  const [alert, setAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchFinesData = async () => {
    setIsLoading(true);
    try {
      const res = await api.get("/circulation/fines");
      if (res.data.success) {
        setFines(res.data.data);
      }
    } catch (err) {
      console.error("Failed to load fines data", err);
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
      fetchFinesData();
    }
  }, [currentUser]);

  const handlePayFine = async (id: number) => {
    if (!confirm("Are you sure you want to mark this fine as paid?")) return;
    setActionId(id);
    setAlert(null);
    try {
      const res = await api.post(`/circulation/fines/pay/${id}`);
      if (res.data.success) {
        setAlert({ type: "success", text: res.data.message || "Fine marked as paid successfully!" });
        fetchFinesData();
      }
    } catch (err: any) {
      setAlert({ type: "error", text: err.response?.data?.message || "Failed to settle fine." });
    } finally {
      setActionId(null);
    }
  };

  if (!currentUser) return null;

  // Filter fines locally
  const filteredFines = fines.filter(fine => {
    const matchesSearch = searchQuery 
      ? fine.borrowing.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        fine.borrowing.user.member_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        fine.borrowing.book.title.toLowerCase().includes(searchQuery.toLowerCase())
      : true;

    const matchesStatus = statusFilter ? fine.status === statusFilter : true;

    return matchesSearch && matchesStatus;
  });

  // Calculate statistics
  const totalUnpaid = fines
    .filter(f => f.status === "unpaid")
    .reduce((sum, f) => sum + f.amount, 0);

  const totalCollected = fines
    .filter(f => f.status === "paid")
    .reduce((sum, f) => sum + f.amount, 0);

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <div className="space-y-6">
        {/* Title */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-8 h-8 text-indigo-500" />
            Fines Collection
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Collect member dues, review transaction statements, and track library revenue.
          </p>
        </div>

        {/* Global Action Alert */}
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
                {alert.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                {alert.text}
              </div>
              <button onClick={() => setAlert(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Balance Dashboard Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="glass-panel p-5 sm:p-6 border-l-4 border-l-amber-500"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Outstanding Balance</span>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Rp {totalUnpaid.toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-slate-400 mt-2">Circulation dues yet to be paid by library members.</p>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="glass-panel p-5 sm:p-6 border-l-4 border-l-emerald-500"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Revenue Collected</span>
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Rp {totalCollected.toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-slate-400 mt-2">Dues settled and recorded in the database system.</p>
          </motion.div>
        </div>

        {/* Filter controls */}
        <div className="glass-panel p-5 flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:flex-1">
            <input
              type="text"
              placeholder="Search ledger by student name, member code, book title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all dark:text-white text-sm"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Filter className="w-4 h-4 text-slate-500" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full md:w-48 px-3 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
            >
              <option value="">All Statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
          </div>
        </div>

        {/* ledger list statement */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Organizing ledger entry lists...</p>
          </div>
        ) : filteredFines.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">All Fines Settled</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              No outstanding or recorded fine ledger entries match your filter.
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
                    <th className="p-4">Member Info</th>
                    <th className="p-4">Book Details</th>
                    <th className="p-4">Overdue Details</th>
                    <th className="p-4">Dues Amount</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFines.map((fine) => {
                    const borrow = fine.borrowing;
                    const daysLate = Math.ceil(
                      (new Date(borrow.return_date).getTime() - new Date(borrow.due_date).getTime()) / (1000 * 3600 * 24)
                    );
                    return (
                      <motion.tr 
                        key={fine.id} 
                        variants={itemVariants}
                        className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                              <User className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-semibold text-slate-900 dark:text-white">{borrow.user.name}</div>
                              <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">{borrow.user.member_code}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-semibold text-slate-900 dark:text-white">{borrow.book.title}</div>
                          <div className="text-xs text-slate-400">by {borrow.book.author}</div>
                        </td>
                        <td className="p-4 text-slate-600 dark:text-slate-300 space-y-0.5">
                          <div className="text-xs font-medium">{daysLate > 0 ? `${daysLate} days late` : "Returned late"}</div>
                          <div className="text-[10px] text-slate-400">
                            Due: {new Date(borrow.due_date).toLocaleDateString("id-ID")} • Ret: {new Date(borrow.return_date).toLocaleDateString("id-ID")}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-900 dark:text-white">
                          Rp {fine.amount.toLocaleString("id-ID")}
                          {fine.paid_at && (
                            <div className="text-[9px] font-normal text-slate-400">
                              Paid: {new Date(fine.paid_at).toLocaleDateString("id-ID")}
                            </div>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          {fine.status === "unpaid" ? (
                            <button
                              onClick={() => handlePayFine(fine.id)}
                              disabled={actionId === fine.id}
                              className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 transition-all flex items-center gap-1 ml-auto active:scale-95 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Collect Payment
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Settled
                            </span>
                          )}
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
