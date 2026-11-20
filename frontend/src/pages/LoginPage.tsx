import React, { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Footer } from '../components/layout/Footer';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { useAuth } from '../hooks/useAuth';

type Mode = 'login' | 'register' | '2fa';

export const LoginPage: React.FC = () => {
  const { t } = useTranslation();
  const { user, login, register, loginWithTwoFactor, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // NEW: github callback sends us here with #twofa=<temp token> (2fa user) or ?error=<reason> (see githubCallback)
  const githubTwoFa = new URLSearchParams(location.hash.slice(1)).get('twofa');
  const githubError = new URLSearchParams(location.search).get('error');

  // NEW: only our own reasons get a specific text, anything else is the generic one
  const githubErrorMessage = (reason: string) => {
    switch (reason) {
      case 'github_email_taken':
        return t('auth.githubEmailTaken', 'An account with this email already exists. Log in with your password instead.');
      case 'github_no_email':
        return t('auth.githubNoEmail', 'Your GitHub account has no verified email address.');
      default:
        return t('auth.githubFailed', 'GitHub login failed. Please try again.');
    }
  };

  const [mode, setMode] = useState<Mode>(githubTwoFa ? '2fa' : 'login'); // CHANGED: start on the code screen for 2fa github users
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [tempToken, setTempToken] = useState(githubTwoFa ?? ''); // CHANGED: temp token can come from github
  const [error, setError] = useState<string | null>(githubError ? githubErrorMessage(githubError) : null); // CHANGED
  const [isSubmitting, setIsSubmitting] = useState(false);

  // NEW: values are read above, now clean the address bar: no temp token left in history, no error coming back on reload
  // must stay ABOVE the "if (user) return" below, hooks cant come after an early return
  useEffect(() => {
    if (location.hash || location.search) navigate('/login', { replace: true });
  }, [location.hash, location.search, navigate]);

  //RequireAuth stashes where the user was headed so we can send them back
  const from = (location.state as { from?: string } | null)?.from ?? '/feed';

  if (user) return <Navigate to={from} replace />;


  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === 'register') {
        await register(username.trim(), email, password);
      } else if (mode === 'login') {
        const outcome = await login(email, password);
        if (outcome.status === '2fa') {
          setTempToken(outcome.tempToken);
          setMode('2fa');
          return;
        }
      } else {
        await loginWithTwoFactor(tempToken, code);
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('common.genericError', 'Something went wrong'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = {
    login: t('auth.loginTitle', 'Welcome back'),
    register: t('auth.registerTitle', 'Create an account'),
    '2fa': t('auth.twoFactorTitle', 'Two-factor verification'),
  }[mode];

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-brand-bg text-brand-text px-4">
      <LanguageSwitcher className="absolute top-4 right-4" />

      <Card className="w-full max-w-sm p-8">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1 text-center">
            <p className="text-lg font-black">
              ft_transcendence<span className="text-brand-accent">.</span>
            </p>
            <h1 className="text-sm font-semibold text-brand-muted">{title}</h1>
          </div>

          {mode === '2fa' ? (
            <Input
              label={t('auth.code', 'Authenticator code')}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              autoFocus
            />
          ) : (
            <div className="space-y-4">
              {mode === 'register' && (
                <Input
                  label={t('auth.username', 'Username')}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={20}
                  autoComplete="username"
                  required
                />
              )}
              <Input
                label={t('auth.email', 'Email')}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <Input
                label={t('auth.password', 'Password')}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === 'register' ? 8 : undefined}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                required
              />
            </div>
          )}

          {/* why we ended up here, only until they log in again or hit a real error */}
          {sessionExpired && !error && mode === 'login' && (
            <p className="text-xs font-semibold text-brand-muted break-words" role="status">
              {t('auth.sessionExpired', 'Your session expired, please log in again.')}
            </p>
          )}

          {error && (
            <p className="text-xs font-semibold text-danger break-words" role="alert">
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="primary"
            className="w-full"
            disabled={isSubmitting || (mode === '2fa' && code.length !== 6)}
          >
            {mode === 'register'
              ? t('auth.register', 'Sign up')
              : mode === '2fa'
              ? t('auth.verify', 'Verify')
              : t('auth.login', 'Log in')}
          </Button>

          {mode !== '2fa' && (
            //a real link, not fetch: the browser has to actually go to github.com and show its page
            <a
              href="/api/auth/github"
              className="flex w-full items-center justify-center rounded-xl border-2 border-brand-muted/40 px-5 py-3 text-sm font-bold text-brand-text transition-all duration-150 hover:bg-brand-muted/10"
            >
              {t('auth.githubLogin', 'Continue with GitHub')}
            </a>
          )}

          <p className="text-xs text-center text-brand-muted">
            {mode === 'login' && (
              <button type="button" onClick={() => switchMode('register')} className="font-bold hover:text-brand-text">
                {t('auth.noAccount', "Don't have an account? Sign up")}
              </button>
            )}
            {mode === 'register' && (
              <button type="button" onClick={() => switchMode('login')} className="font-bold hover:text-brand-text">
                {t('auth.haveAccount', 'Already have an account? Log in')}
              </button>
            )}
            {mode === '2fa' && (
              <button
                type="button"
                onClick={() => {
                  setCode('');
                  switchMode('login');
                }}
                className="font-bold hover:text-brand-text"
              >
                {t('auth.backToLogin', 'Back to login')}
              </button>
            )}
          </p>
        </form>
      </Card>

      <Footer />
    </div>
  );
};
