"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { 
  BookOpen, Clock, AlertTriangle, DollarSign, 
  ArrowLeftRight, Search, ChevronRight, Activity, Calendar
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";
import Link from "next/link";

interface MemberStats {
  current_borrowed: number;
  current_reserved: number;
  overdue_count: number;
  unpaid_fines: number;
}

interface BorrowingRecord {
  id: number;
  book: {
    title: string;
    author: string;
    cover_image?: string;
  };
  borrow_date: string | null;
  due_date: string | null;
  return_date: string | null;
  status: "pending" | "borrowed" | "returned" | "overdue";
}

interface ActivityItem {
  action: string;
  detail: string;
  time: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

export default function MemberDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<MemberStats>({
    current_borrowed: 0,
    current_reserved: 0,
    overdue_count: 0,
    unpaid_fines: 0
  });
  const [borrowings, setBorrowings] = useState<BorrowingRecord[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("librosphere_token");
    const storedUser = localStorage.getItem("librosphere_user");
    
    if (!token || !storedUser) {
      router.push("/login");
      return;
    }

    const parsedUser = JSON.parse(storedUser);
    if (parsedUser.role !== "member") {
      router.push("/dashboard");
      return;
    }
    
    setUser(parsedUser);

    const fetchDashboardData = async () => {
      try {
        const res = await api.get("/dashboard/stats");
        if (res.data.success) {
          const { stats, my_borrowings, recent_activity } = res.data.data;
          setStats(stats);
          setBorrowings(my_borrowings || []);
          setActivities(recent_activity || []);
        }
      } catch (err) {
        console.error("Failed to load member dashboard stats", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, [router]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/member/catalog?search=${encodeURIComponent(searchQuery)}`);
    } else {
      router.push("/member/catalog");
    }
  };

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Loading your profile...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Active Loans",
      value: stats.current_borrowed,
      icon: BookOpen,
      color: "indigo",
      bgClass: "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
    },
    {
      label: "Reservations",
      value: stats.current_reserved,
      icon: Clock,
      color: "teal",
      bgClass: "bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400"
    },
    {
      label: "Overdue Books",
      value: stats.overdue_count,
      icon: AlertTriangle,
      color: "red",
      bgClass: stats.overdue_count > 0 
        ? "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 animate-pulse" 
        : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"
    },
    {
      label: "Unpaid Fines",
      value: `Rp ${stats.unpaid_fines.toLocaleString("id-ID")}`,
      icon: DollarSign,
      color: "amber",
      bgClass: "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400"
    }
  ];

  return (
    <DashboardLayout role="member" userName={user.name}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        {/* Welcome Section & Fast Search */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              Hello, {user.name}!
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Member Code: <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">{user.member_code}</span> • Welcome back to the library.
            </p>
          </motion.div>

          <motion.div variants={itemVariants}>
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="text"
                placeholder="Quick book search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-white/70 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all dark:text-white text-sm"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <button 
                type="submit"
                className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-indigo-700 transition-colors font-medium"
              >
                Search
              </button>
            </form>
          </motion.div>
        </div>

        {/* Stats Grid */}
        <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                variants={itemVariants}
                whileHover={{ scale: 1.02, y: -2 }}
                className="glass-panel p-5 sm:p-6 cursor-default"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-slate-500 dark:text-slate-400">{card.label}</span>
                  <div className={`p-2.5 rounded-xl ${card.bgClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {card.value}
                </p>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Active Loans & Reservations */}
          <motion.div variants={itemVariants} className="lg:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-indigo-500" />
                My Active Books
              </h2>
              <Link href="/member/borrowings" className="text-sm text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-4">
              {borrowings.length === 0 ? (
                <div className="glass-panel p-8 text-center text-slate-500 dark:text-slate-400">
                  <BookOpen className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700 mb-3" />
                  <p className="font-medium">No active borrowings or reservations.</p>
                  <p className="text-xs text-slate-400 mt-1">Explore our catalog to find and reserve books.</p>
                  <Link href="/member/catalog" className="inline-block mt-4 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl transition-colors">
                    Explore Catalog
                  </Link>
                </div>
              ) : (
                borrowings.map((borrow) => (
                  <div 
                    key={borrow.id} 
                    className="glass-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-600 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="text-3xl bg-indigo-50 dark:bg-indigo-950/30 p-2.5 rounded-xl">📘</div>
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{borrow.book.title}</h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{borrow.book.author}</p>
                        
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2.5 text-xs text-slate-400">
                          {borrow.borrow_date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              Borrowed: {new Date(borrow.borrow_date).toLocaleDateString("id-ID")}
                            </span>
                          )}
                          {borrow.due_date && (
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Due: {new Date(borrow.due_date).toLocaleDateString("id-ID")}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                        borrow.status === "borrowed" ? "text-indigo-700 bg-indigo-100 dark:text-indigo-400 dark:bg-indigo-900/30" :
                        borrow.status === "pending" ? "text-amber-700 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30" :
                        borrow.status === "overdue" ? "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30" :
                        "text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30"
                      }`}>
                        {borrow.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>

          {/* Activity Log */}
          <motion.div variants={itemVariants} className="space-y-6">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-teal-500" />
              Recent Logs
            </h2>

            <div className="glass-panel p-5 space-y-4">
              {activities.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-4">No recent activity logs available.</p>
              ) : (
                activities.map((act, index) => (
                  <div key={index} className="flex gap-3 text-sm border-b border-slate-100 dark:border-slate-800/60 pb-3 last:border-b-0 last:pb-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 flex-shrink-0" />
                    <div>
                      <p className="font-semibold text-slate-800 dark:text-slate-200 leading-snug">{act.action}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{act.detail}</p>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block mt-1">{act.time}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
