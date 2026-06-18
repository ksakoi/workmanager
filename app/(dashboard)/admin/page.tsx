"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { listAllUsers, type UserWithId } from "@/lib/firestore/users";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function AdminUsersPage() {
  const { user, loading, isAdmin } = useAuth();
  const router = useRouter();
  const [users, setUsers] = useState<UserWithId[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && (!user || !isAdmin)) router.replace("/");
  }, [user, loading, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      setFetching(true);
      try {
        const list = await listAllUsers();
        setUsers(list);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setFetching(false);
      }
    })();
  }, [isAdmin]);

  if (!isAdmin) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">勤怠管理 - ユーザー一覧</h1>
        <p className="text-sm text-muted-foreground">
          全ユーザーの日報・勤務ログを参照・出力できます
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>ユーザー</CardTitle>
          <CardDescription>{users.length} 名</CardDescription>
        </CardHeader>
        <CardContent>
          {fetching ? (
            <div className="py-6 text-sm text-muted-foreground">
              読み込み中...
            </div>
          ) : error ? (
            <div className="py-6 text-sm text-destructive">
              読み込みエラー: {error}
            </div>
          ) : users.length === 0 ? (
            <div className="py-6 text-sm text-muted-foreground">
              ユーザーがいません
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">メール</th>
                    <th className="py-2 pr-4">名前</th>
                    <th className="py-2 pr-4 w-24"></th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-t">
                      <td className="py-2 pr-4">{u.email}</td>
                      <td className="py-2 pr-4">{u.displayName || "-"}</td>
                      <td className="py-2 pr-4">
                        <Link href={`/admin/${u.id}`}>
                          <Button size="sm" variant="outline">
                            詳細
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
