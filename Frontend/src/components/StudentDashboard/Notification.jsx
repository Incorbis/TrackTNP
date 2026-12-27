import { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  User,
  Users,
  UserCheck,
  CheckCircle,
} from 'lucide-react';

import { useTheme } from '../../Utils/context/ThemeContext';
import { notificationsApi } from '../../Utils/api/NotificationApi';


export default function VolunteerNotifications({ userType = 'student' }) {

  const { theme: themeMode } = useTheme();
  const isDarkTheme = themeMode === 'dark';


  // ============================================================
  // THEME
  // ============================================================

  const theme = isDarkTheme
    ? {
        background: 'bg-gradient-to-br from-slate-950 to-slate-900',
        cardBg: 'bg-slate-900',
        cardBorder: 'border-slate-700',
        cardShadow: 'shadow-lg shadow-black/20',
        cardHoverShadow: 'hover:shadow-2xl hover:shadow-black/40',
        textPrimary: 'text-slate-50',
        textSecondary: 'text-slate-400',
        textTertiary: 'text-slate-500',
        modalHeader: 'bg-slate-800',
        modalHeaderBorder: 'border-slate-700',
        emptyStateBg: 'bg-slate-800/50',
        emptyStateIcon: 'text-slate-600',
      }
    : {
        background: 'bg-gradient-to-br',
        cardBg: 'bg-white',
        cardBorder: 'border-slate-200',
        cardShadow: 'shadow-md',
        cardHoverShadow: 'hover:shadow-xl',
        textPrimary: 'text-slate-900',
        textSecondary: 'text-slate-600',
        textTertiary: 'text-slate-400',
        modalHeader: 'bg-slate-50',
        modalHeaderBorder: 'border-slate-200',
        emptyStateBg: 'bg-slate-50',
        emptyStateIcon: 'text-slate-400',
      };


  // ============================================================
  // STATE
  // ============================================================

  const [notifications, setNotifications] = useState([]);

  const [readNotifications, setReadNotifications] = useState(
    new Set()
  );

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');


  // ============================================================
  // FETCH NOTIFICATIONS FROM DJANGO
  // ============================================================

  useEffect(() => {
    fetchNotifications();
  }, []);


  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError('');

      const data = await notificationsApi.list();

       const nextNotifications = Array.isArray(data) ? data : [];
       setNotifications(nextNotifications);
       setReadNotifications(
         new Set(
           nextNotifications
             .filter((notification) => notification.isRead === true)
             .map((notification) => notification.id)
         )
       );

    } catch (err) {
      console.error('Failed to fetch notifications:', err);

      setError(
        err?.message ||
        'Unable to load notifications.'
      );
    } finally {
      setLoading(false);
    }
  };


  // ============================================================
  // FILTER
  // ============================================================
  //
  // IMPORTANT:
  // The backend will eventually decide which notifications
  // belong to this student based on:
  //
  // college + department + year
  //
  // Therefore we do NOT filter students manually here.
  //
  // The API should return only notifications intended for
  // the logged-in student.
  //
  // ============================================================

  const filteredNotifications = notifications.filter(
    (notification) => {

      if (userType === 'student') {
        return true;
      }

      return true;
    }
  );


  // ============================================================
  // UNREAD COUNT
  // ============================================================

  const unreadCount = filteredNotifications.filter(
    (notification) =>
      !readNotifications.has(notification.id)
  ).length;


  // ============================================================
  // MARK ONE AS READ
  // ============================================================

  const markAsRead = async (id) => {

    // Immediately update UI
    setReadNotifications((previous) => {
      const updated = new Set(previous);
      updated.add(id);
      return updated;
    });


    try {
      await notificationsApi.markRead(id);
    } catch (err) {
      console.error(
        'Failed to mark notification as read:',
        err
      );
    }
  };


  // ============================================================
  // MARK ALL AS READ
  // ============================================================

  const markAllAsRead = async () => {

    const unreadNotifications =
      filteredNotifications.filter(
        (notification) =>
          !readNotifications.has(notification.id)
      );


    // Immediately update UI
    setReadNotifications(
      new Set(
        filteredNotifications.map(
          (notification) => notification.id
        )
      )
    );


    // Mark each notification as read in backend
    try {

      await Promise.all(
        unreadNotifications.map(
          (notification) =>
            notificationsApi.markRead(notification.id)
        )
      );

    } catch (err) {

      console.error(
        'Failed to mark all notifications as read:',
        err
      );

    }
  };


  // ============================================================
  // FORMAT DATE
  // ============================================================

  const formatDate = (dateString) => {

    if (!dateString) {
      return '';
    }

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    const now = new Date();

    const diffInDays = Math.floor(
      (now.getTime() - date.getTime()) /
        (1000 * 60 * 60 * 24)
    );


    if (diffInDays === 0) {
      return 'Today';
    }

    if (diffInDays === 1) {
      return 'Yesterday';
    }

    if (diffInDays > 1 && diffInDays < 7) {
      return `${diffInDays} days ago`;
    }


    return date.toLocaleDateString(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }
    );
  };


  // ============================================================
  // RECIPIENT BADGE
  // ============================================================

  const getRecipientBadge = (type) => {

    switch (type) {

      case 'student':
      case 'students':

        return {
          icon: User,
          label: 'Students',
          color:
            'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        };


      case 'volunteer':
      case 'volunteers':

        return {
          icon: UserCheck,
          label: 'Volunteers',
          color:
            'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
        };


      case 'both':
      case 'all':

        return {
          icon: Users,
          label: 'All',
          color:
            'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
        };


      default:

        return {
          icon: Bell,
          label: 'General',
          color:
            'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400',
        };
    }
  };


  // ============================================================
  // LOADING
  // ============================================================

  if (loading) {

    return (
      <div
        className={`min-h-screen ${theme.background} p-6`}
      >
        <div className="max-w-4xl mx-auto">

          <div className="flex items-center justify-center py-20">

            <div className="text-center">

              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-4"></div>

              <p className={theme.textSecondary}>
                Loading notifications...
              </p>

            </div>

          </div>

        </div>
      </div>
    );
  }


  // ============================================================
  // MAIN UI
  // ============================================================

  return (

    <div
      className={`min-h-screen ${theme.background} p-6`}
    >

      <div className="max-w-4xl mx-auto">


        {/* ====================================================
            HEADER
        ==================================================== */}

        <div className="mb-8">

          <div className="flex justify-between items-start mb-4">

            <div>

              <h1
                className={`text-3xl font-bold ${theme.textPrimary} mb-2`}
              >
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


        {/* ====================================================
            ERROR
        ==================================================== */}

        {error && (

          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-700">

            {error}

            <button
              onClick={fetchNotifications}
              className="ml-3 underline font-medium"
            >
              Retry
            </button>

          </div>

        )}


        {/* ====================================================
            NOTIFICATION CARD
        ==================================================== */}

        <div
          className={`${theme.cardBg} rounded-xl border ${theme.cardBorder} ${theme.cardShadow} overflow-hidden`}
        >


          {/* CARD HEADER */}

          <div
            className={`p-6 ${theme.modalHeader} border-b ${theme.modalHeaderBorder}`}
          >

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

                  <h2
                    className={`text-xl font-semibold ${theme.textPrimary}`}
                  >
                    Your Notifications
                  </h2>

                  <p
                    className={`text-sm ${theme.textSecondary}`}
                  >
                    {unreadCount} unread notification
                    {unreadCount !== 1 ? 's' : ''}
                  </p>

                </div>

              </div>

            </div>

          </div>


          {/* ==================================================
              NOTIFICATION LIST
          ================================================== */}

          <div
            className={`divide-y ${theme.cardBorder}`}
          >

            {filteredNotifications.length === 0 ? (

              <div
                className={`p-12 text-center ${theme.emptyStateBg}`}
              >

                <Bell
                  className={`w-16 h-16 mx-auto mb-4 ${theme.emptyStateIcon}`}
                />

                <p
                  className={`text-lg ${theme.textSecondary}`}
                >
                  No notifications yet
                </p>

                <p
                  className={`text-sm ${theme.textTertiary} mt-2`}
                >
                  You'll see notifications here when coordinators send updates
                </p>

              </div>

            ) : (

              filteredNotifications.map(
                (notification) => {

                  const recipientInfo =
                    getRecipientBadge(
                      notification.notificationType
                    );

                  const RecipientIcon =
                    recipientInfo.icon;

                  const isRead =
                    readNotifications.has(
                      notification.id
                    );


                  return (

                    <div
                      key={notification.id}
                      onClick={() =>
                        markAsRead(notification.id)
                      }
                      className={`p-6 transition-all duration-200 cursor-pointer ${
                        !isRead
                          ? 'bg-blue-50/50 dark:bg-blue-900/10'
                          : ''
                      } ${theme.cardHoverShadow}`}
                    >

                      <div className="flex gap-4">


                        {/* ICON */}

                        <div
                          className={`p-2 rounded-lg h-fit ${
                            !isRead
                              ? 'bg-blue-100 dark:bg-blue-900/30'
                              : 'bg-gray-100 dark:bg-gray-800'
                          }`}
                        >

                          <Bell
                            className={`w-5 h-5 ${
                              !isRead
                                ? 'text-blue-600 dark:text-blue-400'
                                : 'text-gray-400'
                            }`}
                          />

                        </div>


                        {/* CONTENT */}

                        <div className="flex-1">


                          {/* TITLE */}

                          <div className="flex items-start justify-between gap-3 mb-2">

                            <h3
                              className={`text-lg font-semibold ${theme.textPrimary} ${
                                !isRead
                                  ? 'font-bold'
                                  : ''
                              }`}
                            >
                              {notification.title}
                            </h3>


                            {!isRead && (

                              <span className="w-2 h-2 bg-blue-600 rounded-full mt-2 flex-shrink-0"></span>

                            )}

                          </div>


                          {/* MESSAGE */}

                          <p
                            className={`${theme.textSecondary} leading-relaxed mb-3`}
                          >
                            {notification.message}
                          </p>


                          {/* META */}

                          <div className="flex items-center gap-4 flex-wrap">


                            {/* TYPE */}

                            <div
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium ${recipientInfo.color}`}
                            >

                              <RecipientIcon className="w-3.5 h-3.5" />

                              {recipientInfo.label}

                            </div>


                            {/* DATE */}

                            <div
                              className={`flex items-center gap-1.5 text-sm ${theme.textTertiary}`}
                            >

                              <Calendar className="w-4 h-4" />

                              {formatDate(
                                notification.createdAt
                              )}

                            </div>


                            {/* READ */}

                            {isRead && (

                              <div
                                className={`flex items-center gap-1.5 text-xs ${theme.textTertiary}`}
                              >

                                <CheckCircle className="w-3.5 h-3.5" />

                                Read

                              </div>

                            )}

                          </div>

                        </div>

                      </div>

                    </div>

                  );

                }
              )

            )}

          </div>

        </div>

      </div>

    </div>
  );
}
