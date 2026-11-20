import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../components/ui/SectionCard';

export const PrivacyPolicy: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="w-full max-w-3xl mx-auto">
      <SectionCard
        title={t('privacy.title', 'PRIVACY POLICY')}
        description={t('privacy.updated', 'Last updated: November 2026')}
      >
        <div className="space-y-4 text-sm text-brand-text/90 leading-relaxed break-words font-medium">
          <section>
            <h4 className="font-bold text-brand-text mb-1">1. {t('privacy.collectTitle', 'Information We Collect')}</h4>
            <p className="text-brand-text/70">
              {t(
                'privacy.collectBody',
                'For 42 Ft_Transcendence user accounts, we collect basic profile information (username, email, avatar, and 2FA status) necessary to operate your microblogging account.',
              )}
            </p>
          </section>

          {/* <section>
            <h4 className="font-bold text-brand-text mb-1">2. GDPR & Data Control</h4>
            <p className="text-brand-text/70">
              In accordance with GDPR compliance, you maintain full ownership of your data. You may request a complete export or deletion of your blog posts and account history at any time.
            </p>
          </section> */}

          <section>
            <h4 className="font-bold text-brand-text mb-1">3. {t('privacy.cookiesTitle', 'Cookies & Local Storage')}</h4>
            <p className="text-brand-text/70">
              {t(
                'privacy.cookiesBody',
                'We use an essential session cookie to keep you logged in, and local storage for your language preference.',
              )}
            </p>
          </section>

          <section>
            <h4 className="font-bold text-brand-text mb-1">4. {t('privacy.githubTitle', 'Login with GitHub')}</h4>
            <p className="text-brand-text/70">
              {t(
                'privacy.githubBody',
                "If you sign in with GitHub, we receive your GitHub account ID, username, display name, avatar and verified email address. We use them only to create and identify your account. We never receive or store your GitHub password, and we don't keep a GitHub access token after login. You can revoke our access at any time in your GitHub settings under Applications.",
              )}
            </p>
          </section>
        </div>
      </SectionCard>
    </div>
  );
};
