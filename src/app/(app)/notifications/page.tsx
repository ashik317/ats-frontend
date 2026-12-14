"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CalendarDays, CheckCheck, FileText, Trash2, Undo2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/hooks";
import type { Notification, Paginated } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { useToast } from "@/components/toast";
import { Button, Card, cn, EmptyState, ErrorBox, Loading, PageHeader, Pagination, Tabs } from "@/components/ui";

type Filter = "all" | "unread";

function iconFor(type: string) {
  if (type.startsWith("interview")) return CalendarDays;
  if (type === "application_withdrawn") return Undo2;
  return FileText;
}

function notifyShell() {
  window.dispatchEvent(new Event("ats:notifications"));
}

export default function NotificationsPage() {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const list = useApi<Paginated<Notification>>(`/notification-list/?page=${page}${filter === "unread" ? "&is_read=false" : ""}`);

  const markRead = async (item: Notification) => {
    if (item.is_read) return;
    try {
      const updated = await api<Notification>(`/notification-list/${item.alias}/read/`, { method: "POST" });
      list.setData((data) => data && { ...data, results: data.results.map((n) => (n.alias === item.alias ? updated : n)) });
      notifyShell();
    } catch (err) {
      toast.error(err);
    }
  };

  const open = async (item: Notification) => {
    await markRead(item);
    if (item.application) router.push(`/applications/${item.application}`);
  };

  const readAll = async () => {
    try {
      await api("/notification-list/read-all/", { method: "POST" });
      list.reload();
      notifyShell();
    } catch (err) {
      toast.error(err);
    }
  };

  const remove = async (item: Notification) => {
    try {
      await api(`/notification-list/${item.alias}/`, { method: "DELETE" });
      list.reload();
      notifyShell();
    } catch (err) {
      toast.error(err);
    }
  };

  return (
    <>
      <PageHeader
        title="Notifications"
        action={
          <Button variant="outline" onClick={readAll}>
            <CheckCheck className="h-4 w-4" /> Mark all as read
          </Button>
        }
      />
      <Tabs<Filter>
        value={filter}
        onChange={(value) => {
          setFilter(value);
          setPage(1);
        }}
        tabs={[
          { value: "all", label: "All" },
          { value: "unread", label: "Unread" },
        ]}
      />
      <Card>
        {list.loading ? (
          <Loading />
        ) : list.error ? (
          <div className="p-5">
            <ErrorBox error={list.error} />
          </div>
        ) : list.data?.results.length ? (
          <ul className="divide-y divide-slate-100">
            {list.data.results.map((item) => {
              const Icon = iconFor(item.notification_type);
              return (
                <li key={item.alias} className={cn("group flex items-start gap-3 px-5 py-4", !item.is_read && "bg-brand-50/40")}>
                  <span
                    className={cn(
                      "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      item.is_read ? "bg-slate-100 text-slate-500" : "bg-brand-100 text-brand-700",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <button onClick={() => open(item)} className="min-w-0 flex-1 text-left">
                    <p className={cn("text-sm", item.is_read ? "text-slate-700" : "font-semibold text-slate-900")}>{item.title}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{item.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{timeAgo(item.created_at)}</p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    {!item.is_read && (
                      <Button variant="ghost" size="sm" onClick={() => markRead(item)}>
                        Mark read
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => remove(item)} aria-label="Delete">
                      <Trash2 className="h-4 w-4 text-slate-400" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={<Bell className="h-5 w-5" />} title={filter === "unread" ? "You're all caught up" : "No notifications yet"} />
        )}
      </Card>
      {list.data && <Pagination page={page} count={list.data.count} onChange={setPage} />}
    </>
  );
}
