"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { initials } from "@/lib/format";
import { mediaUrl } from "@/lib/api";
import { Avatar, ButtonLink } from "./ui";
import { Logo } from "./Logo";

export function PublicNav() {
  const { user, loading } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Logo />
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 sm:flex">
            <Link href="/jobs" className="hover:text-slate-900">
              Browse jobs
            </Link>
            {!user && (
              <Link href="/register?role=RECRUITER" className="hover:text-slate-900">
                For employers
              </Link>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-2">
          {loading ? null : user ? (
            <Link href="/dashboard" className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
              <span className="hidden text-sm font-medium text-slate-700 sm:inline">Dashboard</span>
              <Avatar text={initials(user)} src={mediaUrl(user.profile_image)} size="sm" />
            </Link>
          ) : (
            <>
              <ButtonLink href="/login" variant="ghost">
                Log in
              </ButtonLink>
              <ButtonLink href="/register">Sign up</ButtonLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} HireTrack</p>
        <div className="flex gap-5">
          <Link href="/jobs" className="hover:text-slate-800">
            Jobs
          </Link>
          <Link href="/register?role=RECRUITER" className="hover:text-slate-800">
            Post a job
          </Link>
          <Link href="/login" className="hover:text-slate-800">
            Log in
          </Link>
        </div>
      </div>
    </footer>
  );
}
