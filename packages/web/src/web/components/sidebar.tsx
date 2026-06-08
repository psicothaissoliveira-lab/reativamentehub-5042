import { Link, useLocation } from "wouter";
import { authClient, clearToken } from "../lib/auth";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Video,
  DollarSign,
  Settings,
  LogOut,
  Brain,
  Bell,
  ChevronRight,
  Sparkles,
} from "lucide-react";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Users, label: "Pacientes", href: "/dashboard/patients" },
  { icon: Sparkles, label: "Leads & Protocolos", href: "/dashboard/leads" },
  { icon: Calendar, label: "Agenda", href: "/dashboard/schedule" },
  { icon: Video, label: "Videochamada", href: "/dashboard/video" },
  { icon: DollarSign, label: "Financeiro", href: "/dashboard/finance" },
  { icon: Settings, label: "Configurações", href: "/dashboard/settings" },
];

export function Sidebar() {
  const [location] = useLocation();
  const { data: session } = authClient.useSession();

  const handleLogout = async () => {
    await authClient.signOut();
    clearToken();
    window.location.href = "/";
  };

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-surface border-r border-border flex flex-col z-40">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-border">
        <Link href="/dashboard">
          <div className="flex items-center gap-3 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center">
              <Brain className="w-4 h-4 text-black" />
            </div>
            <div>
              <p className="text-sm font-bold text-foreground leading-none">ReativaMente</p>
              <p className="text-[10px] text-muted-foreground">Hub Clínico</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(({ icon: Icon, label, href }) => {
          const isActive = location === href || (href !== "/dashboard" && location.startsWith(href));
          return (
            <Link key={href} href={href}>
              <div className={`flex items-center gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-all duration-200 group ${
                isActive
                  ? "bg-rose-brand/10 text-rose-brand border border-rose-brand/20"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-2"
              }`}>
                <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-rose-brand" : ""}`} />
                <span className="text-sm font-medium flex-1">{label}</span>
                {isActive && <ChevronRight className="w-3 h-3 text-rose-brand" />}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="px-3 pb-4 border-t border-border pt-4 space-y-1">
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rose-brand to-lilac-brand flex items-center justify-center text-xs font-bold text-black">
            {session?.user?.name?.charAt(0)?.toUpperCase() ?? "R"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{session?.user?.name ?? "Profissional"}</p>
            <p className="text-[10px] text-muted-foreground truncate">{session?.user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span className="text-sm font-medium">Sair</span>
        </button>
      </div>
    </aside>
  );
}
