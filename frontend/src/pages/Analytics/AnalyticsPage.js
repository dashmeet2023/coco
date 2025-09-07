import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { BarChart3 } from 'lucide-react';

const AnalyticsPage = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('analytics.title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Analyze trends, patterns, and insights from hazard data
        </p>
      </div>

      {/* Analytics Dashboard */}
      <div className="card">
        <div className="card-body">
          <div className="text-center py-12">
            <BarChart3 className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Analytics dashboard coming soon</h3>
            <p className="mt-1 text-sm text-gray-500">
              This page will contain comprehensive analytics and visualizations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
