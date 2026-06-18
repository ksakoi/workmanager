"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { format } from "date-fns";
import { ja } from "date-fns/locale";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { RoleSelection } from "@/components/RoleSelection";

const baseNavItems = [
  { href: "/", label: "ダッシュボード" },
  { href: "/report", label: "日報" },
  { href: "/reports", label: "レポート" },
  { href: "/settings", label: "設定" },
];

const adminNavItem = { href: "/admin", label: "勤怠管理" };

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading, isAdmin, logout, needsRoleSelection } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const navItems = isAdmin ? [...baseNavItems, adminNavItem] : baseNavItems;

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-muted-foreground">
        読み込み中...
      </div>
    );
  }

  if (needsRoleSelection) {
    return <RoleSelection />;
  }

  return (
    <div className="flex min-h-screen">
      <aside className="w-60 shrink-0 border-r bg-card p-4">
        <div className="mb-6 text-lg font-bold">WorkManager</div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "block rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent",
                  active && "bg-accent font-medium",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-8 space-y-2">
          <div className="px-3 text-xs text-muted-foreground">
            {user.displayName ?? user.email}
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start" onClick={logout}>
            ログアウト
          </Button>
        </div>
      </aside>
      <div className="flex flex-1 flex-col">
        <header className="flex h-14 items-center justify-end border-b bg-card px-8">
          <LiveClock />
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}

const LiveClock = () => {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!now) return <div className="h-6" />;

  return (
    <div className="flex items-baseline gap-3 tabular-nums">
      <span className="text-sm text-muted-foreground">
        {format(now, "yyyy年M月d日")}（{format(now, "EEE", { locale: ja })}）
      </span>
      <span className="text-lg font-semibold">{format(now, "HH:mm:ss")}</span>
    </div>
  );
};
