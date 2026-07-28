import React from 'react';
import { SectionCard } from '../components/ui/SectionCard';

export const TermsOfService: React.FC = () => {
  return (
    <div className="w-full max-w-3xl mx-auto">
      <SectionCard
        title="TERMS OF SERVICE"
        description="Last updated: July 2026"
      >
        <div className="space-y-4 text-sm text-brand-text/90 leading-relaxed break-words font-medium">
          <section>
            <h4 className="font-bold text-brand-text mb-1">1. Acceptable Use</h4>
            <p className="text-brand-text/70">
              By accessing ft_transcendence, you agree not to post content that violates community guidelines, harasses other users, or attempts to exploit the platform infrastructure.
            </p>
          </section>

          <section>
            <h4 className="font-bold text-brand-text mb-1">2. Content & Moderation</h4>
            <p className="text-brand-text/70">
              Site Administrators and Moderators reserve the right to remove posts, delete tags, or ban accounts that breach site policies.
            </p>
          </section>

          <section>
            <h4 className="font-bold text-brand-text mb-1">3. Platform Availability</h4>
            <p className="text-brand-text/70">
              This service is provided as part of an educational project for 42 Ft_Transcendence without express warranties.
            </p>
          </section>
        </div>
      </SectionCard>
    </div>
  );
};