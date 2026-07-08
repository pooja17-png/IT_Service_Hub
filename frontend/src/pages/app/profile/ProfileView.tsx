import { Link } from 'react-router-dom';
import {
  Bookmark,
  Building2,
  Clock,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  UserCircle,
} from 'lucide-react';

import { useBookmarks } from '@/hooks/useBookmarks';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { authUserToProfile, useAuth } from '@/auth';
import { PageContainer, PageHeader } from '@/components/common';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { getInitials } from '@/lib/format';

/**
 * Profile — the signed-in employee's account overview. Surfaces the real
 * identity from `/users/me` (name, email, role, department) alongside their
 * live engagement (saved items, recently viewed) so the page reflects the
 * actual session rather than a placeholder.
 */
export function ProfileView() {
  const { user, logout } = useAuth();
  const profile = authUserToProfile(user!);
  const { count: bookmarkCount } = useBookmarks();
  const { recentIds } = useRecentlyViewed();

  const isAdmin = profile.role === 'admin';

  const facts = [
    { icon: Mail, label: 'Email', value: profile.email },
    { icon: Building2, label: 'Department', value: profile.department },
    { icon: UserCircle, label: 'Job title', value: profile.jobTitle },
    { icon: MapPin, label: 'Location', value: 'Headquarters' },
  ];

  const stats = [
    { icon: Bookmark, label: 'Saved items', value: bookmarkCount },
    { icon: Clock, label: 'Recently viewed', value: recentIds.length },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Profile"
        description="Your account details and self-service activity."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Identity card */}
        <Card className="lg:col-span-1">
          <CardContent className="flex flex-col items-center pt-6 text-center">
            <Avatar className="size-20 text-lg">
              {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt="" />}
              <AvatarFallback className="text-lg">{getInitials(profile.name)}</AvatarFallback>
            </Avatar>
            <h2 className="mt-4 text-lg font-semibold text-foreground">{profile.name}</h2>
            <p className="text-sm text-foreground-muted">{profile.jobTitle}</p>
            <Badge variant={isAdmin ? 'brand' : 'neutral'} className="mt-3 gap-1">
              <ShieldCheck className="size-3.5" aria-hidden />
              {isAdmin ? 'Administrator' : 'Employee'}
            </Badge>

            <div className="mt-6 w-full border-t border-border pt-4">
              <Button
                variant="secondary"
                size="md"
                className="w-full"
                leftIcon={<LogOut />}
                onClick={() => void logout()}
              >
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Details + activity */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account details</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              {facts.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-foreground-subtle">{label}</p>
                    <p className="truncate text-sm font-medium text-foreground" title={value}>
                      {value}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your activity</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4">
              {stats.map(({ icon: Icon, label, value }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-lg border border-border bg-surface-muted/40 p-4"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-300">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <p className="text-xl font-semibold tabular-nums text-foreground">{value}</p>
                    <p className="text-xs text-foreground-muted">{label}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <p className="text-center text-sm text-foreground-muted">
            Manage your appearance and notification preferences in{' '}
            <Link to={ROUTES.app.settings} className="font-medium text-brand-600 hover:underline dark:text-brand-300">
              Settings
            </Link>
            .
          </p>
        </div>
      </div>
    </PageContainer>
  );
}
