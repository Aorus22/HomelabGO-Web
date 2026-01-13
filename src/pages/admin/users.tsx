import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, User } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { EmptyState, FullPageLoader } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { adminApi } from "@/lib/api";

interface UserItem {
  id: number;
  username: string;
  role: string;
  deployment_count: number;
  volume_count: number;
  env_file_count: number;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const data = await adminApi.listUsers();
      setUsers(data);
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  if (isLoading) {
    return <FullPageLoader label="Loading users" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title={`Users (${users.length})`} description="Manage user accounts." />

      {users.length === 0 ? (
        <EmptyState title="No users found" description="Create a new user to get started." />
      ) : (
        <div className="grid gap-4">
          {users.map((user) => (
            <Card key={user.id} className="border-border/70">
              <CardContent className="flex items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <User className="size-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{user.username}</span>
                      {user.role === "admin" ? <Badge>Admin</Badge> : null}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {user.deployment_count} deployments - {user.volume_count} volumes
                    </div>
                  </div>
                </div>
                <Button variant="secondary" size="sm" asChild>
                  <Link to={`/admin/users/${user.id}`}>
                    View
                    <ChevronRight className="ml-2 size-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}


