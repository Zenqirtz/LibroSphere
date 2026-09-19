"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ArrowLeftRight, Clock, Calendar, CheckCircle2, AlertTriangle, 
  HelpCircle, BookOpen, AlertCircle, DollarSign, Printer
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";
import { printLoanReceipt } from "@/utils/exportUtils";

interface Fine {
  id: number;
  amount: number;
  status: "unpaid" | "paid";
}

interface Borrowing {
  id: number;
  book: {
    title: string;
    author: string;
  };
  borrow_date: string | null;
  due_date: string | null;
  return_date: string | null;
  status: "pending" | "borrowed" | "returned" | "overdue";
  fine?: Fine;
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

export default function MemberBorrowings() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [activeLoans, setActiveLoans] = useState<Borrowing[]>([]);
  const [loanHistory, setLoanHistory] = useState<Borrowing[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"active" | "history">("active");

  useEffect(() => {
    const token = localStorage.getItem("librosphere_token");
    const storedUser = localStorage.getItem("librosphere_user");
    
    if (!token || !storedUser) {
      router.push("/login");
      return;
    }
    setUser(JSON.parse(storedUser));

    const fetchLoans = async () => {
      try {
        const [activeRes, historyRes] = await Promise.all([
          api.get("/circulation/my-active"),
          api.get("/circulation/my-history")
        ]);

        if (activeRes.data.success) setActiveLoans(activeRes.data.data);
        if (historyRes.data.success) setLoanHistory(historyRes.data.data);
      } catch (err) {
        console.error("Failed to load borrowings", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchLoans();
  }, [router]);

  if (!user) return null;

  return (
    <DashboardLayout role="member" userName={user.name}>
      <div className="space-y-6">
        {/* Title */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <ArrowLeftRight className="w-8 h-8 text-indigo-500" />
            My Borrowings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Track active reservations, borrowing deadlines, and your complete history.
          </p>
        </div>

        {/* Tabs Bar */}
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("active")}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === "active" 
                ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Active & Pending ({activeLoans.length})
          </button>
          <button
            onClick={() => setActiveTab("history")}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === "history" 
                ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Return History ({loanHistory.length})
          </button>
        </div>

        {/* Content Panel */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Retrieving circulation file...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === "active" ? (
              <motion.div
                key="active-tab"
                variants={listVariants}
                initial="hidden"
                animate="visible"
                exit={{ opacity: 0 }}
                className="space-y-4"
              >
                {activeLoans.length === 0 ? (
                  <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
                    <BookOpen className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
                    <h3 className="text-lg font-bold text-slate-800 dark:text-white">No Active Borrowings</h3>
                    <p className="text-sm mt-1 max-w-sm mx-auto">
                      You do not have any active checkouts or pending reservations. Explore the catalog to start reading!
                    </p>
                  </div>
                ) : (
                  activeLoans.map((loan) => {
                    const isOverdue = loan.due_date && new Date(loan.due_date) < new Date() && loan.status === "borrowed";
                    return (
                      <motion.div
                        key={loan.id}
                        variants={itemVariants}
                        className={`glass-panel p-5 border-l-4 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                          isOverdue 
                            ? "border-l-red-500 dark:border-l-red-600 bg-red-50/10 dark:bg-red-950/5" 
                            : loan.status === "pending" 
                            ? "border-l-amber-500 dark:border-l-amber-600" 
                            : "border-l-indigo-500 dark:border-l-indigo-600"
                        }`}
                      >
                        <div className="space-y-3">
                          <div>
                            <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold capitalize mb-2.5 ${
                              isOverdue ? "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30" :
                              loan.status === "pending" ? "text-amber-700 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30" :
                              "text-indigo-700 bg-indigo-100 dark:text-indigo-400 dark:bg-indigo-900/30"
                            }`}>
                              {isOverdue ? "Overdue" : loan.status === "pending" ? "Reservation Pending Approval" : "Borrowed"}
                            </span>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">{loan.book.title}</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">by {loan.book.author}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                            {loan.borrow_date && (
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-indigo-500" />
                                <strong>Borrowed:</strong> {new Date(loan.borrow_date).toLocaleDateString("id-ID")}
                              </span>
                            )}
                            {loan.due_date && (
                              <span className="flex items-center gap-1.5">
                                <Clock className={`w-4 h-4 ${isOverdue ? "text-red-500 animate-pulse" : "text-indigo-500"}`} />
                                <strong>Due Date:</strong> {new Date(loan.due_date).toLocaleDateString("id-ID")}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Status Message & Print */}
                        <div className="flex flex-col items-start md:items-end justify-center gap-2">
                          {loan.status === "pending" && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                              Show your member card to staff to approve.
                            </p>
                          )}
                          {isOverdue && (
                            <div className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 font-bold bg-red-100 dark:bg-red-950/40 px-3 py-1.5 rounded-xl border border-red-500/10">
                              <AlertCircle className="w-4 h-4" />
                              Fines accruing at Rp 1.000/day
                            </div>
                          )}
                          <button
                            onClick={() => printLoanReceipt({
                              id: loan.id,
                              memberName: user.name,
                              memberCode: user.member_code,
                              bookTitle: loan.book.title,
                              bookAuthor: loan.book.author,
                              borrowDate: loan.borrow_date ? new Date(loan.borrow_date).toLocaleDateString("id-ID") : "-",
                              dueDate: loan.due_date ? new Date(loan.due_date).toLocaleDateString("id-ID") : "-",
                              status: loan.status,
                              fines: loan.fine?.amount
                            })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-400 rounded-xl text-xs font-semibold transition-all border border-indigo-200/50 dark:border-indigo-800/50 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            Cetak Bukti Pinjam
                          </button>
                        </div>
                      </motion.div>
                    );
                  })
                )}
              </motion.div>
            ) : (
              <motion.div
                key="history-tab"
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
                        <th className="p-4">Book Title</th>
                        <th className="p-4">Borrow Date</th>
                        <th className="p-4">Return Date</th>
                        <th className="p-4">Fines</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loanHistory.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">
                            No borrowing logs found.
                          </td>
                        </tr>
                      ) : (
                        loanHistory.map((history) => (
                          <tr 
                            key={history.id} 
                            className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            <td className="p-4">
                              <div className="font-semibold text-slate-900 dark:text-white">{history.book.title}</div>
                              <div className="text-xs text-slate-400">{history.book.author}</div>
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-300">
                              {history.borrow_date ? new Date(history.borrow_date).toLocaleDateString("id-ID") : "-"}
                            </td>
                            <td className="p-4 text-slate-600 dark:text-slate-300">
                              {history.return_date ? new Date(history.return_date).toLocaleDateString("id-ID") : "-"}
                            </td>
                            <td className="p-4">
                              {history.fine ? (
                                <span className={`inline-flex items-center gap-1 font-bold ${
                                  history.fine.status === "paid" ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                                }`}>
                                  <DollarSign className="w-3.5 h-3.5" />
                                  Rp {history.fine.amount.toLocaleString("id-ID")}
                                  <span className="text-[10px] opacity-70 font-normal">({history.fine.status})</span>
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td className="p-4">
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30 capitalize">
                                Returned
                              </span>
                            </td>
                            <td className="p-4 text-right">
                              <button
                                onClick={() => printLoanReceipt({
                                  id: history.id,
                                  memberName: user.name,
                                  memberCode: user.member_code,
                                  bookTitle: history.book.title,
                                  bookAuthor: history.book.author,
                                  borrowDate: history.borrow_date ? new Date(history.borrow_date).toLocaleDateString("id-ID") : "-",
                                  dueDate: history.due_date ? new Date(history.due_date).toLocaleDateString("id-ID") : "-",
                                  status: "returned",
                                  fines: history.fine?.amount
                                })}
                                title="Print Slip"
                                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Slip
                              </button>
                            </td>
                          </tr>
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
