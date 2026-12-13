import { useEffect, useState } from 'react';
import { notificationsApi } from '../../../Utils/api/NotificationApi';
import { Bell, Calendar, User, Users, UserCheck, CheckCircle } from 'lucide-react';
import { useTheme } from '../../../Utils/context/ThemeContext'; // Adjust the path based on your structure

export default function VolunteerNotifications({ userType = 'volunteer' }) {
  const { theme: themeMode } = useTheme();
  const isDarkTheme = themeMode === 'dark';

  // Define complete theme styles
  const theme = isDarkTheme ? {
    background: "bg-gradient-to-br from-slate-950 to-slate-900",
    cardBg: "bg-slate-900",
    cardBorder: "border-slate-700",
    cardShadow: "shadow-lg shadow-black/20",
    cardHoverShadow: "hover:shadow-2xl hover:shadow-black/40",
    textPrimary: "text-slate-50",
    textSecondary: "text-slate-400",
    textTertiary: "text-slate-500",
    modalHeader: "bg-slate-800",
    modalHeaderBorder: "border-slate-700",
    emptyStateBg: "bg-slate-800/50",
    emptyStateIcon: "text-slate-600",
  } : {
    background: "bg-gradient-to-br from-slate-50 to-slate-100",
    cardBg: "bg-white",
    cardBorder: "border-slate-200",
    cardShadow: "shadow-md",
    cardHoverShadow: "hover:shadow-xl",
    textPrimary: "text-slate-900",
    textSecondary: "text-slate-600",
    textTertiary: "text-slate-400",
    modalHeader: "bg-slate-50",
    modalHeaderBorder: "border-slate-200",
    emptyStateBg: "bg-slate-50",
    emptyStateIcon: "text-slate-400",
  };

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [readNotifications, setReadNotifications] = useState(new Set());

  useEffect(() => {
    let active = true;

    notificationsApi.list()
      .then(items => {
        if (!active) return;
        setNotifications(items.map(notification => {
          const isBroadcast = !notification.targetColleges?.length
            && !notification.targetDepartments?.length
            && !notification.targetYears?.length;
          return {
            ...notification,
            created_at: notification.createdAt,
            recipient_type: isBroadcast ? 'both' : 'students',
          };
        }));
      })
      .catch(error => {
        if (active) setLoadError(error.message || 'Unable to load notifications.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredNotifications = notifications.filter(notification => {
    if (userType === 'student') {
      if (notification.recipient_type === 'volunteers') return false;
    } else if (userType === 'volunteer') {
      if (notification.recipient_type === 'students') return false;
    }
    return true;
  });

  const isRead = notification => notification.isRead || readNotifications.has(notification.id);
  const unreadCount = filteredNotifications.filter(n => !isRead(n)).length;

  const markAsRead = async (id) => {
    if (readNotifications.has(id) || notifications.find(item => item.id === id)?.isRead) return;
    setActionError("");
    try {
      await notificationsApi.markRead(id);
      setReadNotifications(prev => new Set(prev).add(id));
    } catch (error) {
      setActionError(error.message || 'Unable to mark this notification as read.');
    }
  };

  const markAllAsRead = async () => {
    setActionError("");
    const unread = filteredNotifications.filter(notification => !isRead(notification));
    const results = await Promise.allSettled(
      unread.map(notification => notificationsApi.markRead(notification.id))
    );
    const successfulIds = unread
      .filter((_, index) => results[index].status === 'fulfilled')
      .map(notification => notification.id);
    setReadNotifications(prev => new Set([...prev, ...successfulIds]));
    if (successfulIds.length !== unread.length) {
      setActionError('Some notifications could not be marked as read. Please try again.');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Yesterday';
    if (diffInDays < 7) return `${diffInDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getRecipientBadge = (type) => {
    switch (type) {
      case 'students':
        return { icon: User, label: 'Students', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' };
      case 'volunteers':
        return { icon: UserCheck, label: 'Volunteers', color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' };
      case 'both':
        return { icon: Users, label: 'All', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' };
      default:
        return { icon: Bell, label: 'General', color: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400' };
    }
  };

  return (
    <div className={`min-h-screen ${theme.background} p-6`}>
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className={`text-3xl font-bold ${theme.textPrimary} mb-2`}>
                Notifications
              </h1>
              <p className={theme.textSecondary}>
                Stay updated with latest announcements and updates
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Mark all as read
              </button>
            )}
          </div>
        </div>

        <div className={`${theme.cardBg} rounded-xl border ${theme.cardBorder} ${theme.cardShadow} overflow-hidden`}>
          <div className={`p-6 ${theme.modalHeader} border-b ${theme.modalHeaderBorder}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg relative">
                  <Bell className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div>
                  <h2 className={`text-xl font-semibold ${theme.textPrimary}`}>
                    Your Notifications
                  </h2>
                  <p className={`text-sm ${theme.textSecondary}`}>
                    {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className={`divide-y ${theme.cardBorder}`}>
            {actionError && (
              <p role="alert" className="p-4 text-sm text-red-600">{actionError}</p>
            )}
            {loading ? (
              <p className={`p-12 text-center ${theme.textSecondary}`}>Loading notifications...</p>
            ) : loadError ? (
              <p role="alert" className="p-12 text-center text-red-600">{loadError}</p>
            ) : filteredNotifications.length === 0 ? (
              <div className={`p-12 text-center ${theme.emptyStateBg}`}>
                <Bell className={`w-16 h-16 mx-auto mb-4 ${theme.emptyStateIcon}`} />
                <p className={`text-lg ${theme.textSecondary}`}>
                  No notifications yet
                </p>
                <p className={`text-sm ${theme.textTertiary} mt-2`}>
                  You'll see notifications here when coordinators send updates
                </p>
              </div>
            ) : (
              filteredNotifications.map((notification) => {
                const recipientInfo = getRecipientBadge(notification.recipient_type);
                const RecipientIcon = recipientInfo.icon;
                const notificationIsRead = isRead(notification);

                return (
                  <div
                    key={notification.id}
                    onClick={() => markAsRead(notification.id)}
                    className={`p-6 transition-all duration-200 cursor-pointer ${
                      !notificationIsRead ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''
                    } ${theme.cardHoverShadow}`}
                  >
                    <div className="flex gap-4">
                      <div className={`p-2 rounded-lg h-fit ${!notificationIsRead ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-gray-100 dark:bg-gray-800'}`}>
                        <Bell className={`w-5 h-5 ${!notificationIsRead ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'}`} />
                      </div>

                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className={`text-lg font-semibold ${theme.textPrimary} ${!notificationIsRead ? 'font-bold' : ''}`}>
                            {notification.title}
                          </h3>
                          {!notificationIsRead && (
                            <span className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></span>
                          )}
                        </div>

                        <p className={`${theme.textSecondary} leading-relaxed mb-3`}>
                          {notification.message}
                        </p>

                        <div className="flex items-center gap-4 flex-wrap">
                          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${recipientInfo.color}`}>
                            <RecipientIcon className="w-3.5 h-3.5" />
                            {recipientInfo.label}
                          </div>
                          <div className={`flex items-center gap-1.5 text-sm ${theme.textTertiary}`}>
                            <Calendar className="w-4 h-4" />
                            {formatDate(notification.created_at)}
                          </div>
                          {notificationIsRead && (
                            <div className={`flex items-center gap-1.5 text-xs ${theme.textTertiary}`}>
                              <CheckCircle className="w-3.5 h-3.5" />
                              Read
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}