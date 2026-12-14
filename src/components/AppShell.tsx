"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  FileText,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  UserCog,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { api, mediaUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fullName, initials } from "@/lib/format";
import { ROLES, label } from "@/lib/choices";
import { Logo } from "./Logo";
import { Avatar, cn, Loading } from "./ui";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };

function navFor(role: string | null): NavItem[] {
  if (role === "CANDIDATE")
    return [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/jobs", label: "Find jobs", icon: Search },
      { href: "/applications", label: "My applications", icon: FileText },
      { href: "/interviews", label: "Interviews", icon: CalendarDays },
      { href: "/files", label: "My files", icon: FolderOpen },
      { href: "/notifications", label: "Notifications", icon: Bell },
      { href: "/profile", label: "Profile", icon: UserRound },
    ];
  const items: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/companies", label: "Companies", icon: Building2 },
    { href: "/manage-jobs", label: "Jobs", icon: Briefcase },
    { href: "/applications", label: "Applications", icon: FileText },
    { href: "/interviews", label: "Interviews", icon: CalendarDays },
    { href: "/notifications", label: "Notifications", icon: Bell },
    { href: "/profile", label: "Profile", icon: UserRound },
  ];
  if (role === "ADMIN") items.splice(6, 0, { href: "/users", label: "Users", icon: Users });
  return items;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, role } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [unread, setUnread] = useState(0);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, pathname, router]);

  // Unread notifications: poll once a minute, and again on page changes.
  useEffect(() => {
    if (!user) return;
    const load = () =>
      api<{ unread: number }>("/notification-list/unread-count/")
        .then((data) => setUnread(data.unread))
        .catch(() => undefined);
    load();
    const timer = setInterval(load, 60000);
    window.addEventListener("ats:notifications", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("ats:notifications", load);
    };
  }, [user, pathname]);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!userMenuRef.current?.contains(event.target as Node)) setUserMenu(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (loading || !user) return <Loading />;

  const nav = navFor(role);
  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));

  const sidebar = (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {nav.map(({ href, label: text, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            isActive(href) ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
          )}
        >
          <Icon className="h-4 w-4" />
          <span className="flex-1">{text}</span>
          {href === "/notifications" && unread > 0 && (
            <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );

  const doLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-slate-100 px-5">
          <Logo href="/dashboard" />
        </div>
        {sidebar}
        <div className="border-t border-slate-100 p-3 text-xs text-slate-400">
          Signed in as {label(ROLES, role)}
        </div>
      </aside>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMenuOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <Logo href="/dashboard" />
              <button onClick={() => setMenuOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
          <button className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex-1" />
          <Link
            href="/notifications"
            className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white" />}
          </Link>
          <div className="relative" ref={userMenuRef}>
            <button onClick={() => setUserMenu((v) => !v)} className="flex items-center gap-2 rounded-lg p-1 hover:bg-slate-100">
              <Avatar text={initials(user)} src={mediaUrl(user.profile_image)} size="sm" />
              <span className="hidden text-left sm:block">
                <span className="block text-sm font-medium leading-tight text-slate-800">{fullName(user)}</span>
                <span className="block text-xs leading-tight text-slate-500">{label(ROLES, role)}</span>
              </span>
            </button>
            {userMenu && (
              <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                <p className="truncate border-b border-slate-100 px-4 py-2 text-xs text-slate-500">{user.email}</p>
                <Link href="/profile" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                  <UserCog className="h-4 w-4" /> Profile & security
                </Link>
                <button onClick={doLogout} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

/** Shows children only to recruiters and admins. */
export function StaffOnly({ children }: { children: React.ReactNode }) {
  const { isStaff } = useAuth();
  if (!isStaff)
    return <p className="py-16 text-center text-sm text-slate-500">This page is for recruiters and admins.</p>;
  return <>{children}</>;
}
