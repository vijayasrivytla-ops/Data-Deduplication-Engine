import * as React from "react"
import { Link, useLocation } from "wouter"
import { LayoutDashboard, Database, PlusCircle, Activity, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/entries", label: "Data Entries", icon: Database },
  { href: "/submit", label: "Submit Data", icon: PlusCircle },
  { href: "/logs", label: "Validation Logs", icon: Activity },
]

export function Sidebar() {
  const [location] = useLocation()

  return (
    <div className="flex h-screen w-64 flex-col border-r bg-sidebar">
      <div className="p-6">
        <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-sidebar-primary">
          <ShieldCheck className="h-6 w-6 text-sidebar-primary" />
          <span className="uppercase tracking-widest text-sm">Cloudspace</span>
        </Link>
      </div>
      
      <div className="flex-1 overflow-auto py-4">
        <nav className="grid gap-1 px-4">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors font-mono",
                  isActive 
                    ? "bg-sidebar-primary/10 text-sidebar-primary border border-sidebar-primary/20" 
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-sidebar-border/50">
        <div className="flex items-center gap-2 rounded-md bg-sidebar-accent/50 px-3 py-2 text-xs font-mono text-sidebar-foreground/70">
          <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          System Online
        </div>
      </div>
    </div>
  )
}
