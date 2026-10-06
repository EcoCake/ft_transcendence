import { useState } from 'react';
import { api } from '../lib/api';
import i18n from '../i18n';
import { useAuth } from './useAuth';

//idle -> (enable) setup: show qr + ask code -> verify -> idle w/ 2fa on
//idle -> (disable) disabling: ask code -> disable -> idle w/ 2fa off
export type TwoFactorStep = 'idle' | 'setup' | 'disabling';

export const useTwoFactor = () => {
  const { user, refreshUser } = useAuth();
  const [step, setStep] = useState<TwoFactorStep>('idle');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setError(null);
    setIsBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : i18n.t('common.genericError', 'Something went wrong'));
    } finally {
      setIsBusy(false);
    }
  };

  const startSetup = () =>
    run(async () => {
      const res = await api.post<{ qrCodeDataUrl: string }>('/auth/2fa/setup');
      setQrCodeDataUrl(res.qrCodeDataUrl);
      setStep('setup');
    });

  const startDisable = () => {
    setError(null);
    setStep('disabling');
  };

  //backend wants a fresh code for both enabling and disabling
  const submitCode = (code: string) =>
    run(async () => {
      await api.post(step === 'setup' ? '/auth/2fa/verify' : '/auth/2fa/disable', { code });
      await refreshUser();
      setStep('idle');
      setQrCodeDataUrl(null);
    });

  //the secret from setup stays saved server side but unused until verified,
  //starting setup again just overwrites it so nothing to clean up here
  const cancel = () => {
    setStep('idle');
    setQrCodeDataUrl(null);
    setError(null);
  };

  return {
    isEnabled: user?.twoFactorEnabled ?? false,
    step,
    qrCodeDataUrl,
    error,
    isBusy,
    startSetup,
    startDisable,
    submitCode,
    cancel,
  };
};
