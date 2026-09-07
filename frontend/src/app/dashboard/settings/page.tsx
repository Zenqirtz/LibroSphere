"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Settings, Shield, BookOpen, Clock, AlertCircle, CheckCircle2, User, Key, Save, DollarSign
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
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
};

export default function AdminSettings() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"rules" | "profile">("rules");
  
  // Library Rules settings state
  const [rules, setRules] = useState({
    max_books: "3",
    borrow_duration: "14",
    fine_rate: "1000",
    reserve_holding_window: "2"
  });

  // Password change state
  const [pwdForm, setPwdForm] = useState({
    current_pwd: "",
    new_pwd: "",
    confirm_new_pwd: ""
  });

  // Action status feedback
  const [alert, setAlert] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [savingRules, setSavingRules] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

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

    const fetchSettings = async () => {
      try {
        const res = await api.get("/settings");
        if (res.data.success) {
          setRules({
            max_books: String(res.data.data.max_books || "3"),
            borrow_duration: String(res.data.data.borrow_duration || "14"),
            fine_rate: String(res.data.data.fine_rate || "1000"),
            reserve_holding_window: String(res.data.data.reserve_holding_window || "2")
          });
        }
      } catch (err) {
        console.error("Failed to load settings from backend", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, [router]);

  const handleRulesSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRules(true);
    setAlert(null);
    
    try {
      const res = await api.post("/settings", {
        max_books: parseInt(rules.max_books),
        borrow_duration: parseInt(rules.borrow_duration),
        fine_rate: parseInt(rules.fine_rate),
        reserve_holding_window: parseInt(rules.reserve_holding_window)
      });
      if (res.data.success) {
        setAlert({
          type: "success",
          text: res.data.message || "Library configuration rules updated successfully!"
        });
      }
    } catch (err: any) {
      console.error(err);
      setAlert({
        type: "error",
        text: err.response?.data?.message || "Failed to save configuration settings."
      });
    } finally {
      setSavingRules(false);
    }
  };

  const handlePwdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (pwdForm.new_pwd !== pwdForm.confirm_new_pwd) {
      setAlert({
        type: "error",
        text: "New password and password confirmation do not match."
      });
      return;
    }

    setSavingPwd(true);

    try {
      const res = await api.post("/change-password", {
        current_pwd: pwdForm.current_pwd,
        new_pwd: pwdForm.new_pwd
      });
      if (res.data.success) {
        setPwdForm({ current_pwd: "", new_pwd: "", confirm_new_pwd: "" });
        setAlert({
          type: "success",
          text: res.data.message || "Account password changed successfully."
        });
      }
    } catch (err: any) {
      console.error(err);
      setAlert({
        type: "error",
        text: err.response?.data?.message || "Failed to update account password. Verify your current password."
      });
    } finally {
      setSavingPwd(false);
    }
  };

  if (!currentUser) return null;

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Title */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-8 h-8 text-indigo-500" />
            System Settings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Configure library circulation policies, borrowing restrictions, and adjust administrative options.
          </p>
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
                {alert.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                {alert.text}
              </div>
              <button onClick={() => setAlert(null)} className="text-slate-400 hover:text-slate-650 transition-colors">
                <span>&times;</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs Selection */}
        <div className="flex border-b border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("rules")}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === "rules" 
                ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Circulation Rules
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`px-6 py-3 font-semibold text-sm transition-all relative ${
              activeTab === "profile" 
                ? "text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400" 
                : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            Staff Profile
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Opening settings desk...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === "rules" ? (
              <motion.div
                key="rules-tab"
                variants={itemVariants}
                className="max-w-2xl"
              >
                <form onSubmit={handleRulesSubmit} className="glass-panel p-6 sm:p-8 space-y-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b pb-3 mb-4">
                    <Shield className="w-5 h-5 text-indigo-500" />
                    Borrowing & Circulation Policies
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        Max Book Count per Member
                      </label>
                      <input
                        type="number"
                        value={rules.max_books}
                        onChange={(e) => setRules({ ...rules, max_books: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        required
                        min={1}
                      />
                      <span className="text-[10px] text-slate-400">Total books a member can check out at one time.</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-slate-400" />
                        Borrowing Limit Window (Days)
                      </label>
                      <input
                        type="number"
                        value={rules.borrow_duration}
                        onChange={(e) => setRules({ ...rules, borrow_duration: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        required
                        min={1}
                      />
                      <span className="text-[10px] text-slate-400">Days before a checkout becomes flagged overdue.</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-slate-400" />
                        Late Return Fine Rate (IDR/Day)
                      </label>
                      <input
                        type="number"
                        value={rules.fine_rate}
                        onChange={(e) => setRules({ ...rules, fine_rate: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        required
                        min={0}
                        step={100}
                      />
                      <span className="text-[10px] text-slate-400">Fine accumulated daily for each overdue copy.</span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-slate-400" />
                        Reservation Holding Limit (Days)
                      </label>
                      <input
                        type="number"
                        value={rules.reserve_holding_window}
                        onChange={(e) => setRules({ ...rules, reserve_holding_window: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        required
                        min={1}
                      />
                      <span className="text-[10px] text-slate-400">Days a reserved book is kept before return to stack.</span>
                    </div>
                  </div>

                  <div className="flex pt-4 justify-end border-t border-slate-100 dark:border-slate-800/60">
                    <button
                      type="submit"
                      disabled={savingRules}
                      className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow-md shadow-indigo-500/10 flex items-center gap-2 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                    >
                      {savingRules ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {savingRules ? "Saving Configurations..." : "Save Config Rules"}
                    </button>
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="profile-tab"
                variants={itemVariants}
                className="grid grid-cols-1 lg:grid-cols-2 gap-6"
              >
                {/* Staff details card */}
                <div className="glass-panel p-6 sm:p-8 space-y-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b pb-3 mb-4">
                    <User className="w-5 h-5 text-indigo-500" />
                    Account Information
                  </h3>

                  <div className="space-y-4">
                    <div className="space-y-1">
                      <span className="text-xs text-slate-400 block">Full Name</span>
                      <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{currentUser.name}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs text-slate-400 block">Email Address</span>
                      <p className="text-base font-semibold text-slate-800 dark:text-slate-200">{currentUser.email}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-xs text-slate-400 block">User Access Role</span>
                      <span className="inline-block px-2.5 py-0.5 mt-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-400 text-xs font-bold capitalize rounded-full">
                        {currentUser.role}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Password modification */}
                <div className="glass-panel p-6 sm:p-8 space-y-6">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 border-b pb-3 mb-4">
                    <Key className="w-5 h-5 text-indigo-500" />
                    Security Credentials
                  </h3>

                  <form onSubmit={handlePwdSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Current Password</label>
                      <input
                        type="password"
                        value={pwdForm.current_pwd}
                        onChange={(e) => setPwdForm({ ...pwdForm, current_pwd: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        placeholder="••••••••"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">New Password</label>
                      <input
                        type="password"
                        value={pwdForm.new_pwd}
                        onChange={(e) => setPwdForm({ ...pwdForm, new_pwd: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        placeholder="••••••••"
                        required
                        minLength={8}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Confirm New Password</label>
                      <input
                        type="password"
                        value={pwdForm.confirm_new_pwd}
                        onChange={(e) => setPwdForm({ ...pwdForm, confirm_new_pwd: e.target.value })}
                        className="w-full px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
                        placeholder="••••••••"
                        required
                        minLength={8}
                      />
                    </div>

                    <div className="flex pt-2 justify-end">
                      <button
                        type="submit"
                        disabled={savingPwd}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-indigo-500/10 flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                      >
                        {savingPwd ? (
                          <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Key className="w-3.5 h-3.5" />
                        )}
                        {savingPwd ? "Updating..." : "Update Password"}
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </motion.div>
    </DashboardLayout>
  );
}
