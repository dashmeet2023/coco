import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { FileText, MapPin, Camera, Upload } from 'lucide-react';

const CreateReportPage = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('reports.create')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Report a new ocean hazard with location and media
        </p>
      </div>

      {/* Form */}
      <div className="card">
        <div className="card-body">
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">Report form coming soon</h3>
            <p className="mt-1 text-sm text-gray-500">
              This page will contain a comprehensive form for creating hazard reports.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateReportPage;
