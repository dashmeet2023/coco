import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { X, Home, FileText, Share2, BarChart3, Users, User } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { clsx } from 'clsx';

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const navigation = [
    {
      name: t('nav.dashboard'),
      href: '/app/dashboard',
      icon: Home,
      roles: ['citizen', 'official', 'analyst'],
    },
    {
      name: t('nav.reports'),
      href: '/app/reports',
      icon: FileText,
      roles: ['citizen', 'official', 'analyst'],
    },
    {
      name: t('nav.socialMedia'),
      href: '/app/social-media',
      icon: Share2,
      roles: ['official', 'analyst'],
    },
    {
      name: t('nav.analytics'),
      href: '/app/analytics',
      icon: BarChart3,
      roles: ['official', 'analyst'],
    },
    {
      name: t('nav.users'),
      href: '/app/users',
      icon: Users,
      roles: ['official', 'analyst'],
    },
    {
      name: t('nav.profile'),
      href: '/app/profile',
      icon: User,
      roles: ['citizen', 'official', 'analyst'],
    },
  ];

  const filteredNavigation = navigation.filter(item => 
    item.roles.includes(user?.role)
  );

  const NavItem = ({ item }) => {
    const isActive = location.pathname === item.href || 
      (item.href !== '/app/dashboard' && location.pathname.startsWith(item.href));
    
    return (
      <NavLink
        to={item.href}
        className={clsx(
          'group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors duration-200',
          isActive
            ? 'bg-primary-100 text-primary-900'
            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
        )}
        onClick={onClose}
      >
        <item.icon
          className={clsx(
            'mr-3 h-5 w-5 flex-shrink-0',
            isActive ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-500'
          )}
        />
        {item.name}
      </NavLink>
    );
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-gray-600 opacity-75" />
        </div>
      )}

      {/* Sidebar */}
      <div
        className={clsx(
          'fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
            <div className="flex items-center">
              <div className="h-8 w-8 bg-gradient-ocean rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">INCOIS</span>
              </div>
              <span className="ml-2 text-lg font-semibold text-gray-900">
                Ocean Hazard
              </span>
            </div>
            <button
              type="button"
              className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100"
              onClick={onClose}
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {filteredNavigation.map((item) => (
              <NavItem key={item.name} item={item} />
            ))}
          </nav>

          {/* User info */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="h-8 w-8 bg-primary-100 rounded-full flex items-center justify-center">
                  <User className="h-5 w-5 text-primary-600" />
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
