"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { 
  DollarSign, HelpCircle, Calendar, BookOpen, AlertCircle, CheckCircle2, CreditCard
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";

interface Book {
  title: string;
  author: string;
}

interface Borrowing {
  id: number;
  book: Book;
  borrow_date: string;
  due_date: string;
  return_date: string;
}

interface Fine {
  id: number;
  amount: number;
  status: "unpaid" | "paid";
  paid_at: string | null;
  borrowing: Borrowing;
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

export default function MemberFines() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [fines, setFines] = useState<Fine[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("librosphere_token");
    const storedUser = localStorage.getItem("librosphere_user");
    
    if (!token || !storedUser) {
      router.push("/login");
      return;
    }
    setUser(JSON.parse(storedUser));

    const fetchFines = async () => {
      try {
        const res = await api.get("/circulation/my-fines");
        if (res.data.success) {
          setFines(res.data.data);
        }
      } catch (err) {
        console.error("Failed to load fines", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFines();
  }, [router]);

  if (!user) return null;

  const unpaidTotal = fines
    .filter(f => f.status === "unpaid")
    .reduce((sum, f) => sum + f.amount, 0);

  const paidTotal = fines
    .filter(f => f.status === "paid")
    .reduce((sum, f) => sum + f.amount, 0);

  return (
    <DashboardLayout role="member" userName={user.name}>
      <div className="space-y-6">
        {/* Title */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <DollarSign className="w-8 h-8 text-indigo-500" />
            My Fines
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Review your outstanding balance, payment logs, and circulation penalties.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="glass-panel p-5 sm:p-6 border-l-4 border-l-amber-500"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Unpaid Balance</span>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-xl">
                <AlertCircle className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Rp {unpaidTotal.toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-slate-400 mt-2">Requires in-person settlement at the circulation desk.</p>
          </motion.div>

          <motion.div 
            whileHover={{ scale: 1.01 }}
            className="glass-panel p-5 sm:p-6 border-l-4 border-l-emerald-500"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Total Settled Fines</span>
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Rp {paidTotal.toLocaleString("id-ID")}
            </p>
            <p className="text-xs text-slate-400 mt-2">Settled successfully. Thank you for your cooperation.</p>
          </motion.div>
        </div>

        {/* Payment notice */}
        {unpaidTotal > 0 && (
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/40 rounded-2xl flex gap-3 text-sm text-indigo-800 dark:text-indigo-300">
            <CreditCard className="w-5 h-5 flex-shrink-0 text-indigo-500 mt-0.5" />
            <div>
              <h4 className="font-bold">How to Pay</h4>
              <p className="mt-1 text-slate-600 dark:text-slate-400 leading-relaxed">
                LibroSphere handles transactions locally. Please approach the librarian desk, cite your member code <strong className="font-mono text-indigo-600 dark:text-indigo-400">{user.member_code}</strong>, and settle your dues using cash or mobile banking.
              </p>
            </div>
          </div>
        )}

        {/* Fines History */}
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-8 mb-4">Ledger Statement</h2>
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Loading financial entries...</p>
          </div>
        ) : fines.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-500 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">All Clear!</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              You do not have any fine logs. Keep up the timely returns!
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
                    <th className="p-4">Overdue Period</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Settled At</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {fines.map((fine) => {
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
                          <div className="font-semibold text-slate-900 dark:text-white">{borrow.book.title}</div>
                          <div className="text-xs text-slate-400">by {borrow.book.author}</div>
                        </td>
                        <td className="p-4">
                          <div className="text-slate-700 dark:text-slate-300 font-medium">
                            {daysLate > 0 ? `${daysLate} days late` : "Returned late"}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Due: {new Date(borrow.due_date).toLocaleDateString("id-ID")} • Returned: {new Date(borrow.return_date).toLocaleDateString("id-ID")}
                          </div>
                        </td>
                        <td className="p-4 font-bold text-slate-900 dark:text-white">
                          Rp {fine.amount.toLocaleString("id-ID")}
                        </td>
                        <td className="p-4 text-slate-500">
                          {fine.paid_at ? new Date(fine.paid_at).toLocaleString("id-ID") : "-"}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            fine.status === "paid"
                              ? "text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30"
                              : "text-amber-700 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30"
                          }`}>
                            {fine.status}
                          </span>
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
