"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  BookOpen, Users, ArrowLeftRight, DollarSign, 
  TrendingUp, Clock, AlertTriangle, CheckCircle2,
  ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";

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

export default function AdminDashboard() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [statsData, setStatsData] = useState<any>({
    total_books: 0,
    total_members: 0,
    borrowings_today: 0,
    unpaid_fines: 0
  });
  const [topBooks, setTopBooks] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
    if (!currentUser) return;

    const fetchDashboardStats = async () => {
      try {
        const res = await api.get("/dashboard/stats");
        if (res.data.success) {
          const { stats, top_books, recent_activity, monthly_trend } = res.data.data;
          setStatsData(stats || {
            total_books: 0,
            total_members: 0,
            borrowings_today: 0,
            unpaid_fines: 0
          });
          setTopBooks(top_books || []);
          setRecentActivity(recent_activity || []);
          setMonthlyTrend(monthly_trend || []);
        }
      } catch (err) {
        console.error("Failed to load dashboard stats", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardStats();
  }, [currentUser]);

  if (!currentUser) return null;

  // Build stats items dynamically
  const stats = [
    { 
      label: "Total Books", 
      value: statsData.total_books.toLocaleString("id-ID"), 
      change: "+12%", 
      up: true, 
      icon: BookOpen, 
      color: "indigo",
      bgLight: "bg-indigo-100", bgDark: "dark:bg-indigo-900/30",
      textLight: "text-indigo-600", textDark: "dark:text-indigo-400"
    },
    { 
      label: "Active Members", 
      value: statsData.total_members.toLocaleString("id-ID"), 
      change: "+8%", 
      up: true, 
      icon: Users, 
      color: "teal",
      bgLight: "bg-teal-100", bgDark: "dark:bg-teal-900/30",
      textLight: "text-teal-600", textDark: "dark:text-teal-400"
    },
    { 
      label: "Borrowings Today", 
      value: statsData.borrowings_today.toLocaleString("id-ID"), 
      change: "+23%", 
      up: true, 
      icon: ArrowLeftRight, 
      color: "purple",
      bgLight: "bg-purple-100", bgDark: "dark:bg-purple-900/30",
      textLight: "text-purple-600", textDark: "dark:text-purple-400"
    },
    { 
      label: "Unpaid Fines", 
      value: `Rp ${statsData.unpaid_fines.toLocaleString("id-ID")}`, 
      change: "-5%", 
      up: false, 
      icon: DollarSign, 
      color: "amber",
      bgLight: "bg-amber-100", bgDark: "dark:bg-amber-900/30",
      textLight: "text-amber-600", textDark: "dark:text-amber-400"
    },
  ];

  // Process monthly trend (with fallback for nice chart display)
  const chartData = monthlyTrend && monthlyTrend.length > 0
    ? monthlyTrend
    : [
        { month: "Jan", borrows: 0 },
        { month: "Feb", borrows: 0 },
        { month: "Mar", borrows: 0 },
        { month: "Apr", borrows: 0 },
        { month: "May", borrows: 0 },
      ];

  const maxBorrows = Math.max(...chartData.map(d => d.borrows)) || 1;

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Page Title */}
        <motion.div variants={itemVariants}>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Welcome back! Here&apos;s what&apos;s happening in your library.</p>
        </motion.div>

        {isLoading ? (
          /* Loading skeleton screen */
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="glass-panel p-6 animate-pulse space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
                    <div className="w-12 h-6 bg-slate-200 dark:bg-slate-800 rounded-full" />
                  </div>
                  <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 glass-panel p-6 animate-pulse space-y-4">
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                <div className="h-48 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
              <div className="glass-panel p-6 animate-pulse space-y-4">
                <div className="h-6 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="h-10 bg-slate-200 dark:bg-slate-800 rounded" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Stats Grid */}
            <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
              {stats.map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <motion.div
                    key={stat.label}
                    variants={itemVariants}
                    whileHover={{ scale: 1.02, y: -2 }}
                    className="glass-panel p-5 sm:p-6 cursor-default"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className={`p-3 rounded-2xl ${stat.bgLight} ${stat.bgDark}`}>
                        <Icon className={`w-5 h-5 ${stat.textLight} ${stat.textDark}`} />
                      </div>
                      <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${
                        stat.up 
                          ? "text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30" 
                          : "text-red-700 bg-red-100 dark:text-red-400 dark:bg-red-900/30"
                      }`}>
                        {stat.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {stat.change}
                      </div>
                    </div>
                    <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{stat.label}</p>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* Charts & Activity Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Monthly Trend Chart */}
              <motion.div variants={itemVariants} className="lg:col-span-2 glass-panel p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Monthly Borrowings</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Circulation trend for library activity</p>
                  </div>
                  <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
                    <TrendingUp className="w-4 h-4" />
                    Trend Chart
                  </div>
                </div>
                
                {/* Bar Chart */}
                <div className="flex items-end justify-between gap-3 h-48 px-2">
                  {chartData.map((d, i) => (
                    <div key={d.month + i} className="flex-1 flex flex-col items-center gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{d.borrows}</span>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${(d.borrows / maxBorrows) * 100}%` }}
                        transition={{ delay: 0.3 + i * 0.05, duration: 0.6, ease: "easeOut" }}
                        className="w-full rounded-t-lg bg-gradient-to-t from-indigo-600 to-indigo-400 dark:from-indigo-500 dark:to-indigo-300 min-h-[8px] relative group cursor-pointer"
                      >
                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-xs py-1 px-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                          {d.borrows} borrows
                        </div>
                      </motion.div>
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{d.month}</span>
                    </div>
                  ))}
                </div>
              </motion.div>

              {/* Top Books */}
              <motion.div variants={itemVariants} className="glass-panel p-6">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Top 5 Books</h2>
                {topBooks.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">No borrowing data recorded yet.</p>
                ) : (
                  <div className="space-y-3">
                    {topBooks.map((book, idx) => (
                      <div key={book.id || idx} className="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors">
                        <span className="text-2xl">{book.cover_image || "📘"}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{book.title}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{book.author}</p>
                        </div>
                        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30 px-2 py-1 rounded-full flex-shrink-0">
                          {book.borrowings_count || 0}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            </div>

            {/* Recent Activity */}
            <motion.div variants={itemVariants} className="glass-panel p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Recent Activity</h2>
                <span className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-500 px-2.5 py-1 rounded-full font-medium">Realtime Logs</span>
              </div>
              
              {recentActivity.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">No system activities recorded yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentActivity.map((activity, i) => (
                    <motion.div 
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 + i * 0.04 }}
                      className="flex items-center gap-4 p-3 rounded-xl hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className={`p-2 rounded-xl flex-shrink-0 ${
                        activity.type === "borrow" ? "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400" :
                        activity.type === "return" ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400" :
                        activity.type === "fine" ? "bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400" :
                        activity.type === "overdue" ? "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400" :
                        activity.type === "member" ? "bg-teal-100 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400" :
                        "bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400"
                      }`}>
                        {activity.type === "borrow" ? <ArrowLeftRight className="w-4 h-4" /> :
                         activity.type === "return" ? <CheckCircle2 className="w-4 h-4" /> :
                         activity.type === "fine" ? <DollarSign className="w-4 h-4" /> :
                         activity.type === "overdue" ? <AlertTriangle className="w-4 h-4" /> :
                         activity.type === "member" ? <Users className="w-4 h-4" /> :
                         <BookOpen className="w-4 h-4" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {activity.action} <span className="text-xs font-normal text-slate-400">by {activity.user}</span>
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{activity.detail}</p>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400 flex-shrink-0">
                        <Clock className="w-3.5 h-3.5" />
                        {activity.time}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
