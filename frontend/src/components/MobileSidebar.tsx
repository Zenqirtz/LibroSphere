"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, BookOpen, Users, ArrowLeftRight, 
  DollarSign, BarChart3, Settings, Library, FolderTree, X, LogOut
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import api from "@/utils/api";

interface MobileSidebarProps {
  role: "admin" | "staff" | "member";
  open: boolean;
  onClose: () => void;
}

const adminMenu = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Books", href: "/dashboard/books", icon: BookOpen },
  { label: "Categories", href: "/dashboard/categories", icon: FolderTree },
  { label: "Members", href: "/dashboard/members", icon: Users },
  { label: "Circulation", href: "/dashboard/circulation", icon: ArrowLeftRight },
  { label: "Fines", href: "/dashboard/fines", icon: DollarSign },
  { label: "Reports", href: "/dashboard/reports", icon: BarChart3 },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

const memberMenu = [
  { label: "Dashboard", href: "/member", icon: LayoutDashboard },
  { label: "Catalog", href: "/member/catalog", icon: BookOpen },
  { label: "My Borrowings", href: "/member/borrowings", icon: ArrowLeftRight },
  { label: "My Fines", href: "/member/fines", icon: DollarSign },
];

export default function MobileSidebar({ role, open, onClose }: MobileSidebarProps) {
  const pathname = usePathname();
  const menu = role === "member" ? memberMenu : adminMenu;

  const handleLogout = async () => {
    if (!confirm("Are you sure you want to sign out?")) return;
    try {
      await api.post("/logout");
    } catch (e) {
      console.error("Logout request failed", e);
    } finally {
      localStorage.removeItem("librosphere_token");
      localStorage.removeItem("librosphere_user");
      onClose();
      window.location.href = "/login";
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
            onClick={onClose}
          />
          {/* Panel */}
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed top-0 left-0 bottom-0 z-50 w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl lg:hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-600 rounded-xl text-white">
                  <Library className="w-5 h-5" />
                </div>
                <span className="text-lg font-bold bg-gradient-to-r from-indigo-600 to-teal-500 bg-clip-text text-transparent">
                  LibroSphere
                </span>
              </div>
              <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav */}
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
              {menu.map((item) => {
                const isActive = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={`
                      flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                      ${isActive 
                        ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/30" 
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                      }
                    `}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Sign Out button */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-700 dark:hover:text-red-300 transition-all duration-200 cursor-pointer"
              >
                <LogOut className="w-5 h-5" />
                <span>Sign Out</span>
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
