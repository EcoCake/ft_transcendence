import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../ui/SectionCard';
import { Toggle } from '../ui/Toggle';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import type { TwoFactorStep } from '../../hooks/useTwoFactor';

interface SecuritySettingsCardProps {
  is2FAEnabled: boolean;
  step: TwoFactorStep;
  qrCodeDataUrl: string | null;
  error: string | null;
  isBusy: boolean;
  onStartSetup: () => void;
  onStartDisable: () => void;
  onSubmitCode: (code: string) => void;
  onCancel: () => void;
}

export const SecuritySettingsCard: React.FC<SecuritySettingsCardProps> = ({
  is2FAEnabled,
  step,
  qrCodeDataUrl,
  error,
  isBusy,
  onStartSetup,
  onStartDisable,
  onSubmitCode,
  onCancel,
}) => {
  const { t } = useTranslation();
  const [code, setCode] = useState('');

  //toggle doesnt flip 2fa directly, it starts the setup/disable flow and the
  //state only changes once the backend accepts a code
  const handleToggle = (next: boolean) => {
    if (isBusy || step !== 'idle') return;
    setCode('');
    if (next) onStartSetup();
    else onStartDisable();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length === 6) onSubmitCode(code);
  };

  const handleCancel = () => {
    setCode('');
    onCancel();
  };

  return (
    <SectionCard
      title={t('settings.securityTitle', 'SECURITY')}
      description={t('settings.securityDescription', 'Two-factor authentication preferences')}
      className="md:col-span-2"
    >
      <div className="space-y-4">
        <Toggle
          enabled={is2FAEnabled}
          onChange={handleToggle}
          label={t('settings.enable2FA', 'Enable 2FA Verification')}
        />

        {step !== 'idle' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {step === 'setup' && qrCodeDataUrl && (
              <div className="space-y-2">
                <p className="text-xs text-brand-muted">
                  {t('settings.scanQr', 'Scan this QR code with your authenticator app, then enter the 6-digit code.')}
                </p>
                <img
                  src={qrCodeDataUrl}
                  alt={t('settings.qrAlt', '2FA QR code')}
                  className="w-40 h-40 rounded-xl border border-brand-muted/20 bg-white p-2"
                />
              </div>
            )}
            {step === 'disabling' && (
              <p className="text-xs text-brand-muted">
                {t('settings.disable2FAPrompt', 'Enter a code from your authenticator app to turn off 2FA.')}
              </p>
            )}

            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="123456"
              autoFocus
            />

            <div className="flex gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={handleCancel}>
                {t('settings.cancel', 'Cancel')}
              </Button>
              <Button
                type="submit"
                variant={step === 'disabling' ? 'danger' : 'primary'}
                size="sm"
                disabled={isBusy || code.length !== 6}
              >
                {step === 'disabling'
                  ? t('settings.disable2FA', 'Disable 2FA')
                  : t('settings.verify2FA', 'Verify & enable')}
              </Button>
            </div>
          </form>
        )}

        {error && (
          <p className="text-xs font-semibold text-danger break-words" role="alert">
            {error}
          </p>
        )}
      </div>
    </SectionCard>
  );
};
