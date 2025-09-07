import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Users, 
  TrendingUp,
  MapPin,
  Clock,
  Globe
} from 'lucide-react';

const DashboardPage = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  // Mock data - in real app, this would come from API
  const stats = [
    {
      name: t('dashboard.totalReports'),
      value: '1,234',
      change: '+12%',
      changeType: 'positive',
      icon: FileText,
    },
    {
      name: t('dashboard.pendingReports'),
      value: '89',
      change: '-5%',
      changeType: 'negative',
      icon: Clock,
    },
    {
      name: t('dashboard.validatedReports'),
      value: '1,145',
      change: '+8%',
      changeType: 'positive',
      icon: CheckCircle,
    },
    {
      name: t('dashboard.criticalReports'),
      value: '23',
      change: '+2',
      changeType: 'neutral',
      icon: AlertTriangle,
    },
  ];

  const recentReports = [
    {
      id: 1,
      title: 'High waves observed near Marina Beach',
      hazardType: 'high_waves',
      severity: 'medium',
      status: 'pending',
      location: 'Chennai, Tamil Nadu',
      timestamp: '2 hours ago',
      reporter: 'John Doe',
    },
    {
      id: 2,
      title: 'Coastal erosion in Puri beach area',
      hazardType: 'coastal_erosion',
      severity: 'high',
      status: 'validated',
      location: 'Puri, Odisha',
      timestamp: '4 hours ago',
      reporter: 'Priya Sharma',
    },
    {
      id: 3,
      title: 'Storm surge warning for Kerala coast',
      hazardType: 'storm_surge',
      severity: 'critical',
      status: 'under_review',
      location: 'Kochi, Kerala',
      timestamp: '6 hours ago',
      reporter: 'Raj Kumar',
    },
  ];

  const socialMediaStats = [
    {
      platform: 'Twitter',
      posts: 456,
      hazardRelated: 89,
      sentiment: 'awareness',
    },
    {
      platform: 'Facebook',
      posts: 234,
      hazardRelated: 45,
      sentiment: 'concern',
    },
    {
      platform: 'YouTube',
      posts: 123,
      hazardRelated: 23,
      sentiment: 'neutral',
    },
  ];

  const getHazardTypeLabel = (type) => {
    const types = {
      tsunami: t('hazard.tsunami'),
      cyclone: t('hazard.cyclone'),
      flood: t('hazard.flood'),
      storm_surge: t('hazard.stormSurge'),
      high_waves: t('hazard.highWaves'),
      coastal_erosion: t('hazard.coastalErosion'),
      oil_spill: t('hazard.oilSpill'),
      marine_pollution: t('hazard.marinePollution'),
      severe_weather: t('hazard.severeWeather'),
      other: t('hazard.other'),
    };
    return types[type] || type;
  };

  const getSeverityBadge = (severity) => {
    const badges = {
      low: 'badge-hazard-low',
      medium: 'badge-hazard-medium',
      high: 'badge-hazard-high',
      critical: 'badge-hazard-critical',
    };
    return badges[severity] || 'badge-gray';
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-status-pending',
      under_review: 'badge-status-pending',
      validated: 'badge-status-validated',
      rejected: 'badge-status-rejected',
      resolved: 'badge-status-resolved',
    };
    return badges[status] || 'badge-gray';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {t('dashboard.title')}
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Welcome back, {user?.name}! Here's what's happening with ocean hazards today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <div key={index} className="card p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center">
                  <stat.icon className="h-5 w-5 text-primary-600" />
                </div>
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    {stat.name}
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {stat.value}
                    </div>
                    <div className={`ml-2 flex items-baseline text-sm font-semibold ${
                      stat.changeType === 'positive' ? 'text-green-600' :
                      stat.changeType === 'negative' ? 'text-red-600' :
                      'text-gray-500'
                    }`}>
                      {stat.change}
                    </div>
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Reports */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">
              {t('dashboard.recentReports')}
            </h3>
          </div>
          <div className="card-body p-0">
            <div className="flow-root">
              <ul className="divide-y divide-gray-200">
                {recentReports.map((report) => (
                  <li key={report.id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {report.title}
                        </p>
                        <div className="mt-1 flex items-center space-x-2">
                          <span className={`badge ${getSeverityBadge(report.severity)}`}>
                            {t(`severity.${report.severity}`)}
                          </span>
                          <span className={`badge ${getStatusBadge(report.status)}`}>
                            {t(`status.${report.status}`)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center text-xs text-gray-500">
                          <MapPin className="h-3 w-3 mr-1" />
                          {report.location}
                          <Clock className="h-3 w-3 ml-2 mr-1" />
                          {report.timestamp}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card-footer">
            <a
              href="/app/reports"
              className="text-sm font-medium text-primary-600 hover:text-primary-500"
            >
              View all reports →
            </a>
          </div>
        </div>

        {/* Social Media Analytics */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-lg font-medium text-gray-900">
              {t('dashboard.socialMediaPosts')}
            </h3>
          </div>
          <div className="card-body p-0">
            <div className="flow-root">
              <ul className="divide-y divide-gray-200">
                {socialMediaStats.map((stat, index) => (
                  <li key={index} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="h-8 w-8 bg-gray-100 rounded-full flex items-center justify-center">
                          <Globe className="h-4 w-4 text-gray-600" />
                        </div>
                        <div className="ml-3">
                          <p className="text-sm font-medium text-gray-900">
                            {stat.platform}
                          </p>
                          <p className="text-xs text-gray-500">
                            {stat.hazardRelated} hazard-related posts
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {stat.posts}
                        </p>
                        <p className="text-xs text-gray-500">
                          Total posts
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card-footer">
            <a
              href="/app/social-media"
              className="text-sm font-medium text-primary-600 hover:text-primary-500"
            >
              View social media analytics →
            </a>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-lg font-medium text-gray-900">Quick Actions</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="/app/reports/create"
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <div className="h-8 w-8 bg-primary-100 rounded-lg flex items-center justify-center">
                <FileText className="h-5 w-5 text-primary-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Create Report</p>
                <p className="text-xs text-gray-500">Report a new hazard</p>
              </div>
            </a>

            <a
              href="/app/analytics"
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <div className="h-8 w-8 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-green-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">View Analytics</p>
                <p className="text-xs text-gray-500">Analyze trends and patterns</p>
              </div>
            </a>

            <a
              href="/app/social-media"
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <Globe className="h-5 w-5 text-blue-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Social Media</p>
                <p className="text-xs text-gray-500">Monitor social platforms</p>
              </div>
            </a>

            <a
              href="/app/users"
              className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors duration-200"
            >
              <div className="h-8 w-8 bg-purple-100 rounded-lg flex items-center justify-center">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Manage Users</p>
                <p className="text-xs text-gray-500">User administration</p>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
