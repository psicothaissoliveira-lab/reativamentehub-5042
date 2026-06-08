import { Sidebar } from "./sidebar";
import { Bell } from "lucide-react";
import { authClient } from "../lib/auth";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function DashboardLayout({ children, title, subtitle, actions }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-60 min-h-screen">
        {/* Top bar */}
        {(title || actions) && (
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border px-8 py-4">
            <div className="flex items-center justify-between">
              <div>
                {title && <h1 className="text-lg font-bold text-foreground">{title}</h1>}
                {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
              </div>
              <div className="flex items-center gap-3">
                {actions}
                <button className="relative w-9 h-9 rounded-xl border border-border flex items-center justify-center hover:border-rose-brand/40 transition-colors">
                  <Bell className="w-4 h-4 text-muted-foreground" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-brand rounded-full" />
                </button>
              </div>
            </div>
          </header>
        )}
        <div className="p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
