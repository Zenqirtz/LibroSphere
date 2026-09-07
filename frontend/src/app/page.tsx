"use client";

import { motion } from "framer-motion";
import { Search, BookOpen, Library, ArrowRight, LogIn, Sun, Moon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/context/ThemeContext";

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/member/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/member/catalog");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      {/* Dynamic Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-500/20 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-teal-500/20 blur-[100px] pointer-events-none" />

      {/* Header */}
      <header className="fixed top-0 w-full z-50 px-6 py-4 transition-all duration-300 glass border-b-0 rounded-b-2xl shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
            <Library className="w-8 h-8" />
            <span className="text-xl font-bold tracking-tight">LibroSphere</span>
          </div>
          <nav className="flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2.5 text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 rounded-xl transition-all"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <Link href="/login" className="flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-full glass hover:bg-white/40 dark:hover:bg-slate-800/40 transition-all">
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-32 pb-20 text-center z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass mb-8 text-sm font-medium text-teal-700 dark:text-teal-300 border border-teal-500/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
            </span>
            Modern Library Management System
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-6 bg-gradient-to-br from-slate-900 to-slate-600 dark:from-white dark:to-slate-400 bg-clip-text text-transparent">
            Discover Your Next <br /> Great Read
          </h1>
          
          <p className="text-lg md:text-xl text-slate-600 dark:text-slate-400 mb-10 max-w-2xl mx-auto">
            Experience lightning-fast catalog search, automated circulation, and a seamless digital library ecosystem tailored for schools and universities.
          </p>

          {/* Search Bar */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="relative max-w-2xl mx-auto mb-16"
          >
            <form onSubmit={handleSearchSubmit} className="glass-panel p-2 flex items-center shadow-xl">
              <div className="pl-4 pr-2 text-slate-400">
                <Search className="w-6 h-6" />
              </div>
              <input 
                type="text" 
                placeholder="Search for books by title, author, or ISBN..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none text-slate-900 dark:text-white px-2 py-3 text-lg placeholder:text-slate-400/70"
              />
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2">
                Search <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </motion.div>

          {/* Stats / Features */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto"
          >
            <div className="glass-panel p-6 flex flex-col items-center gap-3 hover:scale-105 transition-transform duration-300">
              <div className="p-3 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl text-indigo-600 dark:text-indigo-400">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Extensive Catalog</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Access thousands of physical and digital resources instantly.</p>
            </div>
            
            <div className="glass-panel p-6 flex flex-col items-center gap-3 hover:scale-105 transition-transform duration-300">
              <div className="p-3 bg-teal-100 dark:bg-teal-900/30 rounded-2xl text-teal-600 dark:text-teal-400">
                <ArrowRight className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Fast Borrowing</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Reserve books online and pick them up without waiting.</p>
            </div>

            <div className="glass-panel p-6 flex flex-col items-center gap-3 hover:scale-105 transition-transform duration-300">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-2xl text-purple-600 dark:text-purple-400">
                <Library className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white">Smart Fines</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Automated tracking and transparent fine calculation.</p>
            </div>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
