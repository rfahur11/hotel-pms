'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  Plus,
  ShieldCheck,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useLanguage } from '@/lib/i18n';

type StaffRole = 'ADMIN' | 'FRONT_DESK' | 'HOUSEKEEPING';

interface StaffRow {
  id: number;
  username: string;
  email: string | null;
  name: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
}

export function StaffAccountsSection() {
  const { locale } = useLanguage();
  const isId = locale === 'id';

  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<StaffRole>('FRONT_DESK');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState<StaffRow | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const res = await fetch('/api/pms/users', { cache: 'no-store' });
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setStaff(json.users ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isId
          ? 'Gagal memuat akun staf.'
          : 'Failed to load staff accounts.'
      );
    } finally {
      setLoading(false);
    }
  }, [isId]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/pms/users', { cache: 'no-store' });
        if (cancelled) return;
        if (res.status === 403) {
          setForbidden(true);
          return;
        }
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
        setStaff(json.users ?? []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : isId
              ? 'Gagal memuat akun staf.'
              : 'Failed to load staff accounts.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/pms/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, role, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);

      setCreateOpen(false);
      setName('');
      setUsername('');
      setRole('FRONT_DESK');
      setPassword('');
      setNotice(
        isId
          ? `Akun staf @${json.user.username} berhasil dibuat.`
          : `Staff account @${json.user.username} created.`
      );
      await loadStaff();
    } catch (err) {
      setCreateError(
        err instanceof Error ? err.message : 'Failed to create staff account.'
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleActive(user: StaffRow) {
    setTogglingId(user.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/pms/users/${user.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      setStaff((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, isActive: !user.isActive } : u))
      );
      setNotice(
        isId
          ? `Status akun @${user.username} diperbarui.`
          : `Account @${user.username} status updated.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    setResetError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/pms/users/${resetTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.message ?? `HTTP ${res.status}`);
      const uname = resetTarget.username;
      setResetTarget(null);
      setNewPassword('');
      setNotice(
        isId
          ? `Kata sandi untuk @${uname} berhasil direset.`
          : `Password for @${uname} has been reset.`
      );
    } catch (err) {
      setResetError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setResetting(false);
    }
  }

  function roleLabel(r: StaffRole): string {
    if (r === 'ADMIN') return 'Admin';
    if (r === 'HOUSEKEEPING') return 'Housekeeping';
    return isId ? 'Resepsionis' : 'Front Desk';
  }

  return (
    <Card className="mt-6 border-slate-200 bg-white shadow-sm">
      <CardHeader className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base text-slate-900">
              <Users className="h-4 w-4 text-slate-600" />
              {isId ? '4. Akun Staf PMS' : '4. Staff Accounts'}
            </CardTitle>
            <p className="mt-1 text-xs text-slate-500">
              {isId
                ? 'Kelola akun login berbasis username, reset kata sandi, dan nonaktifkan akses staf.'
                : 'Manage username-based staff logins, reset passwords, and deactivate accounts.'}
            </p>
          </div>
          {!forbidden && (
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setCreateError(null);
                setCreateOpen(true);
              }}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              {isId ? 'Tambah Akun Staf' : 'Add Staff Account'}
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {notice && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadStaff()}
              className="h-7 border-rose-300 bg-white text-xs text-rose-800 hover:bg-rose-100"
            >
              {isId ? 'Coba Lagi' : 'Retry'}
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center gap-2 py-6 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{isId ? 'Memuat daftar akun staf...' : 'Loading staff accounts...'}</span>
          </div>
        ) : forbidden ? (
          <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <ShieldCheck className="h-4 w-4 shrink-0 text-slate-500" />
            <span>
              {isId
                ? 'Hanya akun dengan peran Admin yang dapat mengelola akun staf.'
                : 'Only Admin accounts can manage staff credentials.'}
            </span>
          </div>
        ) : staff.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            {isId ? 'Belum ada akun staf terdaftar.' : 'No staff accounts found.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {staff.map((u) => (
              <div
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {u.name}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-700">
                      @{u.username}
                    </span>
                    <Badge
                      variant="outline"
                      className="border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700"
                    >
                      {roleLabel(u.role)}
                    </Badge>
                    <Badge
                      variant="outline"
                      className={
                        u.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-[11px] text-emerald-700'
                          : 'border-rose-200 bg-rose-50 text-[11px] text-rose-700'
                      }
                    >
                      {u.isActive
                        ? isId
                          ? 'Aktif'
                          : 'Active'
                        : isId
                        ? 'Nonaktif'
                        : 'Inactive'}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setResetError(null);
                      setNewPassword('');
                      setResetTarget(u);
                    }}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {isId ? 'Reset Sandi' : 'Reset Password'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={togglingId === u.id}
                    onClick={() => void handleToggleActive(u)}
                    className={
                      u.isActive
                        ? 'h-8 gap-1.5 border-rose-200 text-xs text-rose-700 hover:bg-rose-50'
                        : 'h-8 gap-1.5 border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50'
                    }
                  >
                    {togglingId === u.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : u.isActive ? (
                      <UserX className="h-3.5 w-3.5" />
                    ) : (
                      <UserCheck className="h-3.5 w-3.5" />
                    )}
                    {u.isActive
                      ? isId
                        ? 'Nonaktifkan'
                        : 'Deactivate'
                      : isId
                      ? 'Aktifkan'
                      : 'Activate'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Create Staff Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isId ? 'Tambah Akun Staf Baru' : 'Create Staff Account'}
            </DialogTitle>
            <DialogDescription>
              {isId
                ? 'Akun baru langsung dapat masuk melalui /pms/login menggunakan username.'
                : 'New account can sign in immediately at /pms/login using username.'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            {createError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="staff-name">
                {isId ? 'Nama Lengkap' : 'Full Name'}
              </Label>
              <Input
                id="staff-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isId ? 'cth. Budi Santoso' : 'e.g. Budi Santoso'}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-username">Username</Label>
              <Input
                id="staff-username"
                required
                autoCapitalize="none"
                autoCorrect="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isId ? 'cth. budi.resepsionis' : 'e.g. budi.fd'}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-role">{isId ? 'Peran' : 'Role'}</Label>
              <Select
                value={role}
                onValueChange={(v) => setRole(v as StaffRole)}
              >
                <SelectTrigger id="staff-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FRONT_DESK">
                    {isId ? 'Resepsionis (FRONT_DESK)' : 'Front Desk'}
                  </SelectItem>
                  <SelectItem value="HOUSEKEEPING">Housekeeping</SelectItem>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="staff-password">
                {isId ? 'Kata Sandi Awal' : 'Initial Password'}
              </Label>
              <Input
                id="staff-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isId ? 'Minimal 6 karakter' : 'Minimum 6 characters'}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                {isId ? 'Batal' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={creating} className="gap-1.5">
                {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isId ? 'Simpan Akun' : 'Create Account'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog
        open={Boolean(resetTarget)}
        onOpenChange={(open) => {
          if (!open) setResetTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {isId ? 'Reset Kata Sandi' : 'Reset Password'}
            </DialogTitle>
            <DialogDescription>
              {resetTarget
                ? isId
                  ? `Atur kata sandi baru untuk @${resetTarget.username}.`
                  : `Set a new password for @${resetTarget.username}.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            {resetError && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="reset-new-password">
                {isId ? 'Kata Sandi Baru' : 'New Password'}
              </Label>
              <Input
                id="reset-new-password"
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={isId ? 'Minimal 6 karakter' : 'Minimum 6 characters'}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setResetTarget(null)}
              >
                {isId ? 'Batal' : 'Cancel'}
              </Button>
              <Button type="submit" disabled={resetting} className="gap-1.5">
                {resetting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isId ? 'Simpan Sandi' : 'Save Password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
