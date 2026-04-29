import { useAuth } from "@/_core/hooks/useAuth";
import { getGoogleLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { Bell, Building2, ChevronDown, LogOut, Map, Menu, PlusCircle, User, X } from "lucide-react";
import { getRoleLabel } from "@/lib/civic";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "./ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export default function NavBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifications } = trpc.notifications.list.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  const unreadCount = notifications?.filter((n) => !n.isRead).length ?? 0;

  const navLinks = [
    { href: "/", label: "Home" },
    { href: "/complaints", label: "Complaints" },
    { href: "/map", label: "Map", icon: <Map className="w-3.5 h-3.5" /> },
    ...(isAuthenticated ? [{ href: "/my-complaints", label: "My Reports" }] : []),
    ...(user?.role === "admin"
      ? [
          { href: "/admin", label: "Admin" },
          { href: "/analytics", label: "Analytics" },
        ]
      : []),
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-md">
      <div className="container flex items-center justify-between h-16">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center glow-cyan group-hover:bg-primary/30 transition-all">
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <span className="font-display font-bold text-lg text-foreground">
            City<span className="text-gradient-cyan">Fix</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <button
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                  location === link.href
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                }`}
              >
                {link.icon}
                {link.label}
              </button>
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              {/* Notification bell */}
              <Link href="/my-complaints">
                <button className="relative p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-all">
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>
              </Link>

              {/* Submit button */}
              <Link href="/submit">
                <Button size="sm" className="hidden sm:flex items-center gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90">
                  <PlusCircle className="w-3.5 h-3.5" />
                  Report Issue
                </Button>
              </Link>

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 px-2.5 py-1.5 rounded-md hover:bg-accent transition-all">
                    <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="hidden sm:block text-sm font-medium text-foreground max-w-[100px] truncate">
                      {user?.name ?? "User"}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48 bg-card border-border">
                  <div className="px-3 py-2">
                    <p className="text-sm font-medium text-foreground truncate">{user?.name}</p>
                    <p className="text-xs text-muted-foreground capitalize">{user ? getRoleLabel(user.role) : ""}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/my-complaints" className="cursor-pointer">
                      My Reports
                    </Link>
                  </DropdownMenuItem>
                  {user?.role === "admin" && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link href="/admin" className="cursor-pointer">
                          Admin Dashboard
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/analytics" className="cursor-pointer">
                          Analytics
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={logout}
                    className="text-destructive focus:text-destructive cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => (window.location.href = getGoogleLoginUrl())}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Sign in with Google
            </Button>
          )}

          {/* Mobile menu toggle */}
          <button
            className="md:hidden p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-border bg-card">
          <div className="container py-3 flex flex-col gap-1">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <button
                  onClick={() => setMobileOpen(false)}
                  className={`w-full text-left flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                    location === link.href
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  }`}
                >
                  {link.icon}
                  {link.label}
                </button>
              </Link>
            ))}
            {isAuthenticated && (
              <Link href="/submit">
                <button
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-primary hover:bg-primary/10"
                >
                  <PlusCircle className="w-4 h-4" />
                  Report Issue
                </button>
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
