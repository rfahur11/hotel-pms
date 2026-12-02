'use client';

import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useLanguage } from '@/lib/i18n';

export default function PmsLoginPage() {
  const { locale, setLocale, t } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/pms/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.message ?? `Login failed (HTTP ${res.status})`);
      }

      const rawNext = new URLSearchParams(window.location.search).get('next');
      const safeNext =
        rawNext && rawNext.startsWith('/pms') && !rawNext.startsWith('//')
          ? rawNext
          : null;
      const target =
        safeNext ||
        data.redirectTo ||
        (data?.user?.role === 'HOUSEKEEPING' ? '/pms/room-board' : '/pms');

      window.location.assign(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.pmsLogin.authFailed);
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/40 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">{t.pmsLogin.title}</CardTitle>
            </div>
            <div className="inline-flex items-center rounded-md border bg-muted/50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLocale('id')}
                className={`rounded px-2 py-0.5 transition-colors ${
                  locale === 'id'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLocale('en')}
                className={`rounded px-2 py-0.5 transition-colors ${
                  locale === 'en'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                EN
              </button>
            </div>
          </div>
          <CardDescription>{t.pmsLogin.subtitle}</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="pms-username">{t.pmsLogin.usernameLabel}</Label>
              <Input
                id="pms-username"
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t.pmsLogin.usernamePlaceholder}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pms-password">{t.pmsLogin.passwordLabel}</Label>
              <div className="relative">
                <Input
                  id="pms-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? t.pmsLogin.hidePassword
                      : t.pmsLogin.showPassword
                  }
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" disabled={loading} className="w-full gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? t.pmsLogin.submitting : t.pmsLogin.submit}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
