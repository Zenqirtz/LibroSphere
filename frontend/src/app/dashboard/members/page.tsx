"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, Search, UserCheck, ShieldAlert, Check, X, Shield, 
  Phone, Mail, MapPin, ToggleLeft, ToggleRight, Filter
} from "lucide-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/api";

interface User {
  id: number;
  member_code: string | null;
  name: string;
  email: string;
  role: "admin" | "staff" | "member";
  phone: string | null;
  address: string | null;
  status: "pending" | "active" | "inactive";
  created_at: string;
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

export default function AdminMembers() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  
  // Action state
  const [actionUserId, setActionUserId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const url = `/users?search=${encodeURIComponent(searchQuery)}${statusFilter ? `&status=${statusFilter}` : ""}${roleFilter ? `&role=${roleFilter}` : ""}`;
      const res = await api.get(url);
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (err) {
      console.error("Failed to fetch users", err);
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
      fetchUsers();
    }
  }, [currentUser, statusFilter, roleFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleApprove = async (userId: number) => {
    setActionUserId(userId);
    setToastMessage(null);
    try {
      const res = await api.post(`/users/approve/${userId}`);
      if (res.data.success) {
        setToastMessage({ type: "success", text: res.data.message || "Member account activated!" });
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: "active" } : u));
      }
    } catch (err: any) {
      setToastMessage({ type: "error", text: err.response?.data?.message || "Approve failed." });
    } finally {
      setActionUserId(null);
    }
  };

  const handleToggleStatus = async (userId: number) => {
    setActionUserId(userId);
    setToastMessage(null);
    try {
      const res = await api.post(`/users/toggle-status/${userId}`);
      if (res.data.success) {
        setToastMessage({ type: "success", text: res.data.message || "User status updated." });
        const toggledUser = res.data.data;
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: toggledUser.status } : u));
      }
    } catch (err: any) {
      setToastMessage({ type: "error", text: err.response?.data?.message || "Action failed." });
    } finally {
      setActionUserId(null);
    }
  };

  if (!currentUser) return null;

  return (
    <DashboardLayout role={currentUser.role} userName={currentUser.name}>
      <div className="space-y-6">
        {/* Title Section */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-8 h-8 text-indigo-500" />
            Member Management
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Approve pending school memberships and manage active system accounts.
          </p>
        </div>

        {/* Global Toast / Feedback */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className={`p-4 rounded-xl border flex items-center justify-between gap-3 shadow-md ${
                toastMessage.type === "success" 
                  ? "bg-emerald-100 dark:bg-emerald-950/30 border-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                  : "bg-red-100 dark:bg-red-950/30 border-red-500/20 text-red-800 dark:text-red-300"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold">
                {toastMessage.type === "success" ? <Check className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                {toastMessage.text}
              </div>
              <button onClick={() => setToastMessage(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Filters and Search Bar */}
        <div className="glass-panel p-5 flex flex-col lg:flex-row gap-4 items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="relative w-full lg:max-w-md">
            <input
              type="text"
              placeholder="Search by name, email, or member code..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all dark:text-white"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          </form>

          <div className="flex flex-wrap items-center gap-4 w-full lg:w-auto">
            {/* Status Filter */}
            <div className="flex items-center gap-2 flex-1 sm:flex-initial">
              <Filter className="w-4 h-4 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full sm:w-40 px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            {/* Role Filter */}
            <div className="flex items-center gap-2 flex-1 sm:flex-initial">
              <Shield className="w-4 h-4 text-slate-500" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="w-full sm:w-40 px-3 py-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:text-white text-sm"
              >
                <option value="">All Roles</option>
                <option value="member">Member</option>
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
        </div>

        {/* Users Table */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-10 h-10 border-4 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin" />
            <p className="text-slate-500 text-sm">Fetching user records...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="glass-panel p-12 text-center text-slate-500 dark:text-slate-400">
            <Users className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 mb-4" />
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No Users Found</h3>
            <p className="text-sm mt-1 max-w-sm mx-auto">
              We couldn&apos;t find any database entries matching your search. Try resetting your search terms.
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
                    <th className="p-4">Name / Info</th>
                    <th className="p-4">Contact</th>
                    <th className="p-4">Role</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <motion.tr 
                      key={user.id} 
                      variants={itemVariants}
                      className="border-b border-slate-100 dark:border-slate-800/40 hover:bg-slate-100/30 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="p-4">
                        <div className="font-bold text-slate-900 dark:text-white">{user.name}</div>
                        {user.member_code && (
                          <div className="text-xs font-mono text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">
                            {user.member_code}
                          </div>
                        )}
                        {user.address && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1 max-w-xs truncate">
                            <MapPin className="w-3 h-3 flex-shrink-0" />
                            <span>{user.address}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span>{user.email}</span>
                        </div>
                        {user.phone && (
                          <div className="flex items-center gap-1.5 text-xs">
                            <Phone className="w-3.5 h-3.5 text-slate-400" />
                            <span>{user.phone}</span>
                          </div>
                        )}
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold capitalize ${
                          user.role === "admin" ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400" :
                          user.role === "staff" ? "bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400" :
                          "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400"
                        }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                          user.status === "active" ? "text-emerald-700 bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-900/30" :
                          user.status === "pending" ? "text-amber-700 bg-amber-100 dark:text-amber-400 dark:bg-amber-900/30 font-semibold animate-pulse" :
                          "text-slate-700 bg-slate-100 dark:text-slate-400 dark:bg-slate-800"
                        }`}>
                          {user.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {user.status === "pending" && (
                            <button
                              onClick={() => handleApprove(user.id)}
                              disabled={actionUserId === user.id}
                              className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white rounded-xl text-xs font-semibold shadow-md shadow-emerald-500/10 transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Approve Member
                            </button>
                          )}
                          
                          {user.role === "member" && user.status !== "pending" && (
                            <button
                              onClick={() => handleToggleStatus(user.id)}
                              disabled={actionUserId === user.id}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold shadow-md transition-all flex items-center gap-1 active:scale-95 disabled:opacity-50 ${
                                user.status === "active"
                                  ? "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
                                  : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-500/10"
                              }`}
                            >
                              {user.status === "active" ? (
                                <>
                                  <ToggleRight className="w-3.5 h-3.5 text-emerald-500" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <ToggleLeft className="w-3.5 h-3.5 text-slate-400" />
                                  Activate
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
