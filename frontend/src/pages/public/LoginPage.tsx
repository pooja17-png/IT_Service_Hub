import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { isApiError } from '@/api/errors';
import { useAuth } from '@/auth';
import { Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

/**
 * LoginPage — the real authentication form (Blueprint §9.1), rendered inside
 * <AuthLayout>. It calls `useAuth().login`, which hits `POST /auth/login`,
 * stores the token pair, and loads the profile. On success we route by role:
 * admins land in the Enterprise Control Center, everyone else in their portal.
 * If the user was bounced here from a protected route, we return them there.
 */

const loginSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login, isLoggingIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const redirectFor = (isAdmin: boolean): string => {
    const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    if (from && from !== ROUTES.login) return from;
    return isAdmin ? ROUTES.admin.dashboard : ROUTES.app.dashboard;
  };

  const submitHandler = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const user = await login(values.email, values.password);
      void navigate(redirectFor(user.primaryRole === 'admin'), { replace: true });
    } catch (err) {
      setFormError(isApiError(err) ? err.userMessage : 'Unable to sign in. Please try again.');
    }
  });

  return (
    <Card className="border-none bg-transparent shadow-none">
      <CardContent className="p-0">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Welcome back</h1>
        <p className="mt-1.5 text-sm text-foreground-muted">
          Sign in to your IT Service Hub account.
        </p>

        <form
          onSubmit={(event) => void submitHandler(event)}
          noValidate
          className="mt-8 flex flex-col gap-4"
        >
          <FormField
            label="Email"
            required
            error={errors.email?.message ?? ''}
            renderControl={(a11y) => (
              <Input
                {...a11y}
                {...register('email')}
                type="email"
                autoComplete="username"
                placeholder="you@company.com"
                invalid={!!errors.email}
                autoFocus
              />
            )}
          />
          <FormField
            label="Password"
            required
            error={errors.password?.message ?? ''}
            renderControl={(a11y) => (
              <Input
                {...a11y}
                {...register('password')}
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                invalid={!!errors.password}
              />
            )}
          />

          {formError && (
            <p role="alert" className="text-sm font-medium text-danger">
              {formError}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isLoggingIn}>
            {isLoggingIn ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
