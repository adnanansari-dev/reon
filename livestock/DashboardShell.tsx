"use client";

import React, { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  Home, Milk, Stethoscope, Calendar, Settings, Bot, Shield 
} from "lucide-react";

interface DashboardShellProps {
  children: ReactNode;
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
}

export default function DashboardShell({ children, user }: DashboardShellProps) {
  const pathname = usePathname();

  const navigation = [
    { name: "My Farm", href: "/livestock-dashboard/farm", icon: Home },
    { name: "Milk Yields", href: "/livestock-dashboard/milk", icon: Milk },
    { name: "Pregnancy Tracker", href: "/livestock-dashboard/pregnancy", icon: Calendar },
    { name: "Emergency Vets", href: "/livestock-dashboard/vets", icon: Stethoscope },
    { name: "VetMate Assistant", href: "/livestock-dashboard/ai", icon: Bot },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row text-slate-900 dark:text-slate-100">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between shrink-0">
        <div>
          {/* App Branding */}
          <div className="flex items-center gap-2 px-2 py-3 border-b border-slate-100 dark:border-slate-800 mb-4">
            <div className="p-2 bg-blue-600 rounded-xl text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-none">Livestock Hub</h1>
              <p className="text-xs text-slate-400 mt-0.5">Farm Co-Pilot</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Footer Profile */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 flex items-center justify-center font-bold text-xs">
              {user?.name?.[0] || "F"}
            </div>
            <div className="text-xs">
              <p className="font-semibold text-slate-800 dark:text-slate-200">{user?.name || "Farmer User"}</p>
              <p className="text-slate-400 truncate max-w-[120px]">{user?.email || "owner@farm.com"}</p>
            </div>
          </div>
          <button title="Settings" className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400">
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Dashboard Area */}
      <main className="flex-1 p-6 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}