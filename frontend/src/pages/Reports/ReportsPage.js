import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { FileText, Plus, Filter, Search } from 'lucide-react';

const ReportsPage = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('reports.title')}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            View and manage hazard reports
          </p>
        </div>
        <a
          href="/app/reports/create"
          className="btn-primary inline-flex items-center"
        >
          <Plus className="mr-2 h-4 w-4" />
          {t('reports.create')}
        </a>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search reports..."
                  className="input pl-10"
                />
              </div>
            </div>
            <button className="btn-outline inline-flex items-center">
              <Filter className="mr-2 h-4 w-4" />
              {t('common.filter')}
            </button>
          </div>
        </div>
      </div>

      {/* Reports List */}
      <div className="card">
        <div className="card-body">
          <div className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No reports found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Get started by creating a new hazard report.
            </p>
            <div className="mt-6">
              <a
                href="/app/reports/create"
                className="btn-primary inline-flex items-center"
              >
                <Plus className="mr-2 h-4 w-4" />
                {t('reports.create')}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportsPage;
