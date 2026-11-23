import React from 'react';
import { useTranslation } from 'react-i18next';
import { SectionCard } from '../components/ui/SectionCard';

export const TermsOfService: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="w-full max-w-3xl mx-auto">
      <SectionCard
        title={t('terms.title', 'TERMS OF SERVICE')}
        description={t('terms.updated', 'Last updated: November 2026')}
      >
        <div className="space-y-4 text-sm text-brand-text/90 leading-relaxed break-words font-medium">
          <section>
            <h4 className="font-bold text-brand-text mb-1">1. {t('terms.useTitle', 'Acceptable Use')}</h4>
            <p className="text-brand-text/70">
              {t(
                'terms.useBody',
                'By accessing ft_transcendence, you agree not to post illegal, hateful or sexually explicit content, not to harass other users, and not to attempt to exploit the platform infrastructure.',
              )}
            </p>
          </section>

          <section>
            <h4 className="font-bold text-brand-text mb-1">2. {t('terms.moderationTitle', 'Content & Moderation')}</h4>
            <p className="text-brand-text/70">
              {t(
                'terms.moderationBody',
                'Site Administrators and Moderators reserve the right to remove posts and comments, as well as modify names and bios or delete accounts that breach these terms.',
              )}
            </p>
          </section>

          <section>
            <h4 className="font-bold text-brand-text mb-1">3. {t('terms.availabilityTitle', 'Platform Availability')}</h4>
            <p className="text-brand-text/70">
              {t(
                'terms.availabilityBody',
                'This service is provided as part of an educational project for 42 Ft_Transcendence without express warranties.',
              )}
            </p>
          </section>
        </div>
      </SectionCard>
    </div>
  );
};
