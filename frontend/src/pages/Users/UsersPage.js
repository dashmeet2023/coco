import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { Users } from 'lucide-react';

const UsersPage = () => {
  const { t } = useLanguage();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('users.title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Manage users and their roles in the system
        </p>
      </div>

      {/* Users Management */}
      <div className="card">
        <div className="card-body">
          <div className="text-center py-12">
            <Users className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">User management coming soon</h3>
            <p className="mt-1 text-sm text-gray-500">
              This page will allow administrators to manage users and their roles.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UsersPage;
