import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Share2 } from 'lucide-react';

const SocialMediaPage = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('social.title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Monitor and analyze social media posts for hazard-related content
        </p>
      </div>

      {/* Social Media Analytics */}
      <div className="card">
        <div className="card-body">
          <div className="text-center py-12">
            <Share2 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Social media analytics coming soon</h3>
            <p className="mt-1 text-sm text-gray-500">
              This page will show social media posts and analytics related to ocean hazards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SocialMediaPage;
