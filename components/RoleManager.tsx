"use client";

import { useEffect, useState } from "react";
import { getAuth } from "firebase/auth";
import { Trash2, Loader2, RefreshCw, BookOpen } from "lucide-react";
import { app } from "../lib/firebase";

const auth = getAuth(app);

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: "admin" | "user" | "guest";
  createdAt: number;
  lastActive: number;
}

export default function RoleManager() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState<string | null>(null);
  const currentUser = auth.currentUser;

  const fetchUsers = async () => {
    if (!currentUser) return;
    setIsLoading(true);
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch("/api/admin/users", {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (!res.ok) {
        throw new Error("Failed to load users list");
      }
      const data = await res.json();
      setUsers(data);
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Could not load user accounts.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (targetUid: string, newRole: string) => {
    if (!currentUser) return;
    setIsMutating(targetUid);
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch("/api/admin/update-role", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUid, newRole })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to update role");
      }

      setUsers(prev =>
        prev.map(u => (u.uid === targetUid ? { ...u, role: newRole as any } : u))
      );
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to change user permissions.");
    } finally {
      setIsMutating(null);
    }
  };

  const handleDeleteUser = async (targetUid: string, targetName: string) => {
    if (!currentUser) return;
    if (!confirm(`Are you sure you want to permanently delete user "${targetName}"?`)) return;

    setIsMutating(targetUid);
    try {
      const token = await currentUser.getIdToken();
      const res = await fetch("/api/admin/delete-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUid })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete user");
      }

      setUsers(prev => prev.filter(u => u.uid !== targetUid));
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to delete user account.");
    } finally {
      setIsMutating(null);
    }
  };

  const admins = users.filter(u => u.role === "admin");
  const verifiedUsers = users.filter(u => u.role === "user");
  const guests = users.filter(u => u.role === "guest");

  const getIsOnline = (lastActive: number) => {
    return lastActive > Date.now() - 5 * 60 * 1000;
  };

  const onlineCount = users.filter(u => getIsOnline(u.lastActive)).length;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 md:py-12 animate-fade-in relative z-10">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-[400px] bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-full blur-[100px] -z-10" />

      <div className="bg-white/90 dark:bg-zinc-900/90 backdrop-blur-xl rounded-3xl p-6 md:p-8 shadow-2xl border border-zinc-200/50 dark:border-zinc-800/50 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-white mb-2">Manage Roles</h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400 flex items-center gap-3">
              Review user accounts and change their permissions.
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400">
                <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                {onlineCount} Online
              </span>
            </p>
          </div>
          <button
            onClick={fetchUsers}
            disabled={isLoading}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-black text-zinc-700 dark:text-zinc-300 font-semibold text-xs transition-all hover:bg-zinc-100 dark:hover:bg-zinc-900 disabled:opacity-50 active:scale-95 shadow-sm cursor-pointer"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Refresh List
          </button>
        </div>

        {isLoading && users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-500 dark:text-zinc-400">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500 mb-3" />
            <p className="text-sm font-semibold">Loading user directories...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <UserColumn
              title="Administrators"
              badgeColor="text-purple-650 bg-purple-50 dark:bg-purple-950/40 dark:text-purple-400"
              count={admins.length}
              userList={admins}
              currentUserUid={currentUser?.uid || ""}
              isMutating={isMutating}
              onRoleChange={handleRoleChange}
              onDelete={handleDeleteUser}
            />

            <UserColumn
              title="Verified Users"
              badgeColor="text-blue-650 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400"
              count={verifiedUsers.length}
              userList={verifiedUsers}
              currentUserUid={currentUser?.uid || ""}
              isMutating={isMutating}
              onRoleChange={handleRoleChange}
              onDelete={handleDeleteUser}
            />

            <UserColumn
              title="Guests / Pending"
              badgeColor="text-orange-650 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400"
              count={guests.length}
              userList={guests}
              currentUserUid={currentUser?.uid || ""}
              isMutating={isMutating}
              onRoleChange={handleRoleChange}
              onDelete={handleDeleteUser}
            />
          </div>
        )}
      </div>
    </div>
  );
}

interface UserColumnProps {
  title: string;
  badgeColor: string;
  count: number;
  userList: UserProfile[];
  currentUserUid: string;
  isMutating: string | null;
  onRoleChange: (uid: string, role: string) => Promise<void>;
  onDelete: (uid: string, name: string) => Promise<void>;
}

function UserColumn({
  title,
  badgeColor,
  count,
  userList,
  currentUserUid,
  isMutating,
  onRoleChange,
  onDelete
}: UserColumnProps) {
  const getIsOnline = (lastActive: number) => {
    return lastActive > Date.now() - 5 * 60 * 1000;
  };

  return (
    <div className="bg-zinc-50/50 dark:bg-black/40 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl p-4 flex flex-col h-[520px]">
      <div className="flex items-center justify-between border-b border-zinc-200/30 dark:border-zinc-800/30 pb-3 mb-4 shrink-0">
        <h3 className="font-bold text-sm text-zinc-800 dark:text-zinc-200">{title}</h3>
        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${badgeColor}`}>
          {count}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-2 scrollbar-thin">
        {userList.length === 0 && (
          <div className="text-center py-10 text-xs text-zinc-400 dark:text-zinc-500 font-semibold select-none">
            No accounts in this category
          </div>
        )}
        
        {userList.map(user => {
          const isMe = user.uid === currentUserUid;
          const isTargetAdmin = user.role === "admin";
          const online = getIsOnline(user.lastActive);
          const mutating = isMutating === user.uid;

          const canChangeRole = !isMe && !isTargetAdmin;
          const canDelete = !isMe && !isTargetAdmin;
          const initial = (user.displayName || user.email || "?").charAt(0).toUpperCase();

          return (
            <div
              key={user.uid}
              className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/40 dark:border-zinc-800/40 shadow-sm flex items-center justify-between gap-3 group relative transition-colors"
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-sm text-zinc-700 dark:text-zinc-300 border border-zinc-250/20 dark:border-zinc-700/20">
                    {initial}
                  </div>
                  <span
                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-zinc-900 shadow-sm
                    ${online ? "bg-green-500 animate-pulse" : "bg-zinc-400"}`}
                  />
                </div>
                <div className="text-left overflow-hidden">
                  <div className="font-semibold text-xs text-zinc-900 dark:text-zinc-100 truncate flex items-center gap-1.5">
                    {user.displayName}
                  </div>
                  <div className="text-[10px] text-zinc-400 dark:text-zinc-500 truncate mt-0.5 font-medium">
                    @{user.email.replace("@speechgenie.local", "")}
                  </div>
                  {isMe && (
                    <span className="text-[9px] font-bold text-purple-600 dark:text-purple-400 tracking-wider">
                      YOUR ACCOUNT
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {mutating ? (
                  <Loader2 className="w-4 h-4 animate-spin text-blue-500 mr-2" />
                ) : (
                  <>
                    <div className="relative">
                      <select
                        value={user.role}
                        disabled={!canChangeRole}
                        onChange={(e) => onRoleChange(user.uid, e.target.value)}
                        className={`appearance-none text-xs font-semibold px-2.5 py-1.5 rounded-lg border focus:outline-none transition-all pr-6 cursor-pointer text-zinc-800 dark:text-zinc-200
                        ${canChangeRole
                          ? "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 border-zinc-250 dark:border-zinc-700"
                          : "bg-zinc-100 dark:bg-zinc-800/40 border-transparent opacity-65 cursor-not-allowed"}`}
                      >
                        <option value="admin">Admin</option>
                        <option value="user">User</option>
                        <option value="guest">Guest</option>
                      </select>
                      {canChangeRole && (
                        <div className="absolute right-2 top-2.5 pointer-events-none">
                          <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      )}
                    </div>

                    {canDelete && (
                      <button
                        onClick={() => onDelete(user.uid, user.displayName)}
                        className="p-1.5 text-zinc-450 hover:text-red-500 dark:text-zinc-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-lg transition-colors cursor-pointer"
                        title="Delete Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
