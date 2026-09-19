"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeftRight, Clock, Calendar, Check, X, ShieldAlert,
  Search, CheckCircle2, User, BookOpen, AlertTriangle, AlertCircle, DollarSign,
  Printer, Download
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";
import { exportToCSV, printLoanReceipt } from "@/utils/exportUtils";

interface UserRecord {
  name: string;
  member_code: string;
}

interface FineRecord {
  id: number;
  amount: number;
  status: "unpaid" | "paid";
}

interface CirculationRecord {
  id: number;
  book_id: number;
  user_id: number;
  borrow_date: string | null;
  due_date: string | null;
  return_date: string | null;
  status: "pending" | "borrowed" | "returned" | "overdue";
  user: UserRecord;
  book: {
    title: string;
    author: string;
  };
  fine?: FineRecord;
}

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } }
};

export default function AdminCirculation() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeLoans, setActiveLoans] = useState<CirculationRecord[]>([]);
  const [loanHistory, setLoanHistory] = useState<CirculationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"pending" | "borrowed" | "history">("pending");
  const [searchQuery, setSearchQuery] = useState("");

  // Action status states
  const [actionId, setActionId] = useState<number | null>(null);
  const [alert, setAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchCirculationData = async () => {
    setIsLoading(true);
    try {
      const [activeRes, historyRes] = await Promise.all([
        api.get("/circulation/active"),
        api.get("/circulation/history")
      ]);

      if (activeRes.data.success) {
        // Active contains both pending and borrowed
        setActiveLoans(activeRes.data.data);
      }
      if (historyRes.data.success) {
        setLoanHistory(historyRes.data.data);
      }
    } catch (err) {
      console.error("Failed to load circulation files", err);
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
      fetchCirculationData();
    }
  }, [currentUser]);

  const handleApprove = async (id: number) => {
    setActionId(id);
    setAlert(null);
    try {
      const res = await api.post(`/circulation/approve/${id}`);
      if (res.data.success) {
        setAlert({ type: "success", text: res.data.message || "Borrowing request approved successfully!" });
        fetchCirculationData();
        setActiveTab("borrowed"); // Switch to borrowed tab
      }
    } catch (err: any) {
      setAlert({ type: "error", text: err.response?.data?.message || "Failed to approve borrowing request." });
    } finally {
      setActionId(null);
    }
  };

  const handleReturn = async (id: number) => {
    setActionId(id);
    setAlert(null);
    try {
      const res = await api.post(`/circulation/return/${id}`);
      if (res.data.success) {
        setAlert({ type: "success", text: res.data.message || "Book returned successfully!" });
        fetchCirculationData();
        setActiveTab("history"); // Switch to history tab
      }
    } catch (err: any) {
      setAlert({ type: "error", text: err.response?.data?.message || "Failed to process book return." });
    } finally {
      setActionId(null);
    }
  };

  if (!currentUser) return null;

  // Filter local loans by tab and search query
  const searchFilter = (record: CirculationRecord) => {
    if (!searchQuery) return true;
    const term = searchQuery.toLowerCase();
    return (
      record.user.name.toLowerCase().includes(term) ||
      record.user.member_code.toLowerCase().includes(term) ||
      record.book.title.toLowerCase().includes(term)
    );
  };

  const pendingReservations = activeLoans.filter(loan => loan.status === "pending").filter(searchFilter);
  const activeCheckouts = activeLoans.filter(loan => loan.status === "borrowed" || loan.status === "overdue").filter(searchFilter);
  const historicalReturns = loanHistory.filter(searchFilter);

  const handleExportCirculation = () => {
    const list = activeTab === "history" ? historicalReturns : (activeTab === "pending" ? pendingReservations : activeCheckouts);
    const headers = ["ID", "Member Code", "Member Name", "Book Title", "Author", "Status", "Borrow Date", "Due Date", "Return Date"];
    const rows = list.map(item => [
      item.id,
      item.user?.member_code || "",
      item.user?.name || "",
      item.book?.title || "",
      item.book?.author || "",
      item.status,
      item.borrow_date ? new Date(item.borrow_date).toLocaleDateString("id-ID") : "-",
      item.due_date ? new Date(item.due_date).toLocaleDateString("id-ID") : "-",
      item.return_date ? new Date(item.return_date).toLocaleDateString("id-ID") : "-"
    ]);

    exportToCSV(`circulation_${activeTab}_records`, headers, rows);
  };

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <div className="space-y-6">
        {/* Title & Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <ArrowLeftRight className="w-8 h-8 text-indigo-500" />
              Circulation Desk
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Process checkout approvals, register book returns, print slips, and audit records.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleExportCirculation}
              className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition-all shadow-sm cursor-pointer active:scale-95"
            >
              <Download className="w-4 h-4 text-indigo-500" />
              Export Table CSV
            </button>
          </div>
        </div>

        {/* Action feedback */}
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

        {/* Navigation & Search Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap">
            <button
              onClick={() => setActiveTab("pending")}
              className={`px-5 py-3 font-semibold text-sm transition-all relative ${
                activeTab === "pending" 
                  ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Pending Reservations ({pendingReservations.length})
            </button>
            <button
              onClick={() => setActiveTab("borrowed")}
              className={`px-5 py-3 font-semibold text-sm transition-all relative ${
                activeTab === "borrowed" 
                  ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Active Checkouts ({activeCheckouts.length})
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={`px-5 py-3 font-semibold text-sm transition-all relative ${
                activeTab === "history" 
                  ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              Desk Logs History ({historicalReturns.length})
            </button>
          </div>

          <div className="relative w-full lg:max-w-xs mb-2 lg:mb-0">
            <input
              type="text"
              placeholder="Search active listings..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all dark:text-white text-xs"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Desk View Grid / Table */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Organizing desk lists...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === "pending" && (
              <motion.div
                key="pending-list"
                variants={listVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0 }}
                className="glass-panel overflow-hidden border border-slate-200 dark:border-slate-800"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                        <th className="p-4">Member Info</th>
                        <th className="p-4">Book Reserved</th>
                        <th className="p-4">Reserved Date</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingReservations.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="p-8 text-center text-slate-500">
                            No reservations are pending approval.
                          </td>
                        </tr>
                      ) : (
                        pendingReservations.map((loan) => (
                          <motion.tr 
                            key={loan.id}
                            variants={itemVariants}
                            className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                                  <User className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900 dark:text-white">{loan.user.name}</div>
                                  <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">{loan.user.member_code}</div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="font-semibold text-slate-900 dark:text-white">{loan.book.title}</div>
                              <div className="text-xs text-slate-400">by {loan.book.author}</div>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-400">
                              <span className="flex items-center gap-1.5 text-xs">
                                <Calendar className="w-4 h-4 text-slate-400" />
                                {loan.due_date ? new Date(loan.due_date).toLocaleDateString("id-ID") : "-"}
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => handleApprove(loan.id)}
                                disabled={actionId === loan.id}
                                className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-500/10 transition-all flex items-center gap-1 ml-auto active:scale-95 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Approve Checkout
                              </button>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === "borrowed" && (
              <motion.div
                key="borrowed-list"
                variants={listVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0 }}
                className="glass-panel overflow-hidden border border-slate-200 dark:border-slate-800"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                        <th className="p-4">Member Info</th>
                        <th className="p-4">Book Borrowed</th>
                        <th className="p-4">Checkout Period</th>
                        <th className="p-4">Overdue Fine Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeCheckouts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-500">
                            No books are currently checked out.
                          </td>
                        </tr>
                      ) : (
                        activeCheckouts.map((loan) => {
                          const isOverdue = loan.due_date && new Date(loan.due_date) < new Date();
                          return (
                            <motion.tr 
                              key={loan.id}
                              variants={itemVariants}
                              className={`border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors ${
                                isOverdue ? "bg-red-50/10 dark:bg-red-950/5 border-l-4 border-l-red-500" : ""
                              }`}
                            >
                              <td className="p-4">
                                <div className="flex items-center gap-2">
                                  <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                                    <User className="w-4 h-4" />
                                  </div>
                                  <div>
                                    <div className="font-semibold text-slate-900 dark:text-white">{loan.user.name}</div>
                                    <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">{loan.user.member_code}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4">
                                <div className="font-semibold text-slate-900 dark:text-white">{loan.book.title}</div>
                                <div className="text-xs text-slate-400">by {loan.book.author}</div>
                              </td>
                              <td className="p-4 text-slate-600 dark:text-slate-300 space-y-1">
                                <div className="text-xs">
                                  Borrowed: {loan.borrow_date ? new Date(loan.borrow_date).toLocaleDateString("id-ID") : "-"}
                                </div>
                                <div className={`text-xs flex items-center gap-1 ${isOverdue ? "text-red-500 font-bold" : ""}`}>
                                  <Clock className="w-3.5 h-3.5" />
                                  Due: {loan.due_date ? new Date(loan.due_date).toLocaleDateString("id-ID") : "-"}
                                </div>
                              </td>
                              <td className="p-4">
                                {isOverdue ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30 animate-pulse">
                                    <AlertTriangle className="w-3.5 h-3.5" />
                                    Overdue (accruing)
                                  </span>
                                ) : (
                                  <span className="text-xs text-slate-400">Healthy</span>
                                )}
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => printLoanReceipt({
                                      id: loan.id,
                                      memberName: loan.user.name,
                                      memberCode: loan.user.member_code,
                                      bookTitle: loan.book.title,
                                      bookAuthor: loan.book.author,
                                      borrowDate: loan.borrow_date ? new Date(loan.borrow_date).toLocaleDateString("id-ID") : "-",
                                      dueDate: loan.due_date ? new Date(loan.due_date).toLocaleDateString("id-ID") : "-",
                                      status: loan.status,
                                      fines: loan.fine?.amount
                                    })}
                                    title="Print Borrowing Slip"
                                    className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                                  >
                                    <Printer className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleReturn(loan.id)}
                                    disabled={actionId === loan.id}
                                    className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/10 transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Return Book
                                  </button>
                                </div>
                              </td>
                            </motion.tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === "history" && (
              <motion.div
                key="history-list"
                variants={listVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0 }}
                className="glass-panel overflow-hidden border border-slate-200 dark:border-slate-800"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-800">
                        <th className="p-4">Member Info</th>
                        <th className="p-4">Book Title</th>
                        <th className="p-4">Checkout Period</th>
                        <th className="p-4">Returned Date</th>
                        <th className="p-4">Overdue Fine Status</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historicalReturns.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">
                            No logs found in circulation desk history.
                          </td>
                        </tr>
                      ) : (
                        historicalReturns.map((loan) => (
                          <motion.tr 
                            key={loan.id}
                            variants={itemVariants}
                            className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <div className="p-2 bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 dark:text-indigo-400 rounded-xl">
                                  <User className="w-4 h-4" />
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-900 dark:text-white">{loan.user.name}</div>
                                  <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400">{loan.user.member_code}</div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="font-semibold text-slate-900 dark:text-white">{loan.book.title}</div>
                              <div className="text-xs text-slate-400">by {loan.book.author}</div>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-300 space-y-0.5 text-xs">
                              <div>Borrow: {loan.borrow_date ? new Date(loan.borrow_date).toLocaleDateString("id-ID") : "-"}</div>
                              <div>Due: {loan.due_date ? new Date(loan.due_date).toLocaleDateString("id-ID") : "-"}</div>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-300 text-xs">
                              <span className="flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                {loan.return_date ? new Date(loan.return_date).toLocaleDateString("id-ID") : "-"}
                              </span>
                            </td>
                            <td className="p-4">
                              {loan.fine ? (
                                <span className={`inline-flex items-center gap-1.5 font-bold ${
                                  loan.fine.status === "paid" ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"
                                }`}>
                                  <DollarSign className="w-3.5 h-3.5" />
                                  Rp {loan.fine.amount.toLocaleString("id-ID")}
                                  <span className="text-[10px] font-normal opacity-70">({loan.fine.status})</span>
                                </span>
                              ) : (
                                <span className="text-slate-400 text-xs">None</span>
                              )}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => printLoanReceipt({
                                  id: loan.id,
                                  memberName: loan.user.name,
                                  memberCode: loan.user.member_code,
                                  bookTitle: loan.book.title,
                                  bookAuthor: loan.book.author,
                                  borrowDate: loan.borrow_date ? new Date(loan.borrow_date).toLocaleDateString("id-ID") : "-",
                                  dueDate: loan.due_date ? new Date(loan.due_date).toLocaleDateString("id-ID") : "-",
                                  status: "returned",
                                  fines: loan.fine?.amount
                                })}
                                title="Print Receipt"
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Slip
                              </button>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </DashboardLayout>
  );
}
