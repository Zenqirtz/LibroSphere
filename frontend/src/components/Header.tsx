"use client";

import { useTheme } from "@/context/ThemeContext";
import { Sun, Moon, Bell, Search, Menu, X, Library } from "lucide-react";
import { useState } from "react";
import Link from "next/link";

interface HeaderProps {
  userName?: string;
  userRole?: string;
  onMobileMenuToggle?: () => void;
  mobileMenuOpen?: boolean;
}

export default function Header({ 
  userName = "Admin User", 
  userRole = "admin",
  onMobileMenuToggle,
  mobileMenuOpen 
}: HeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const [showNotifications, setShowNotifications] = useState(false);

  return (
    <header className="sticky top-0 z-30 glass border-b border-white/10">
      <div className="flex items-center justify-between px-4 sm:px-6 py-3">
        {/* Left side: Mobile menu + Search */}
        <div className="flex items-center gap-3">
          <button 
            onClick={onMobileMenuToggle} 
            className="lg:hidden p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          {/* Mobile Logo */}
          <Link href="/" className="lg:hidden flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 rounded-lg text-white">
              <Library className="w-4 h-4" />
            </div>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">LibroSphere</span>
          </Link>

          {/* Desktop Search */}
          <div className="hidden sm:flex items-center gap-2 bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 min-w-[280px]">
            <Search className="w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search anything..." 
              className="bg-transparent border-none outline-none text-sm text-slate-900 dark:text-white placeholder:text-slate-400/70 w-full"
            />
            <kbd className="hidden md:inline-flex items-center text-xs text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">⌘K</kbd>
          </div>
        </div>

        {/* Right side: Actions */}
        <div className="flex items-center gap-2">
          {/* Theme Toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-slate-900"></span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 glass-panel p-4 shadow-2xl">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Notifications</h3>
                <div className="space-y-3">
                  <div className="flex gap-3 p-2 rounded-lg hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="w-2 h-2 bg-indigo-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">New book request from <strong>Budi Santoso</strong></p>
                      <p className="text-xs text-slate-400 mt-0.5">2 minutes ago</p>
                    </div>
                  </div>
                  <div className="flex gap-3 p-2 rounded-lg hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="w-2 h-2 bg-teal-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">Book <strong>&quot;Clean Code&quot;</strong> returned</p>
                      <p className="text-xs text-slate-400 mt-0.5">15 minutes ago</p>
                    </div>
                  </div>
                  <div className="flex gap-3 p-2 rounded-lg hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors">
                    <div className="w-2 h-2 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
                    <div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">3 overdue books require attention</p>
                      <p className="text-xs text-slate-400 mt-0.5">1 hour ago</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="flex items-center gap-3 ml-2 pl-3 border-l border-slate-200 dark:border-slate-700">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-teal-400 flex items-center justify-center text-white text-sm font-bold shadow-lg">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden md:block">
              <p className="text-sm font-medium text-slate-900 dark:text-white leading-tight">{userName}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">{userRole}</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
