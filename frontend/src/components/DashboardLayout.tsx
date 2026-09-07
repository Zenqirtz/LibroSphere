"use client";
 
import { ReactNode, useState } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import MobileSidebar from "@/components/MobileSidebar";
 
interface DashboardLayoutProps {
  children: ReactNode;
  role?: "admin" | "staff" | "member";
  userName?: string;
}
 
export default function DashboardLayout({ children, role = "admin", userName = "Admin User" }: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
 
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
      <Sidebar role={role} />
      <MobileSidebar role={role} open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      
      <div className="lg:ml-64 transition-all duration-300">
        <Header 
          userName={userName} 
          userRole={role} 
          onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
          mobileMenuOpen={mobileMenuOpen}
        />
        <main className="p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
