import React from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { FiX, FiCheck, FiTrash2 } from 'react-icons/fi';
import { Link } from 'react-router-dom';

export default function NotificationCenter({ isOpen, onClose }) {
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    loading,
  } = useNotifications();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end select-none">
      <div className="absolute inset-0 bg-rose-950/25 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white border-l border-rose-100 flex flex-col h-full shadow-2xl z-10">
        <div className="flex items-center justify-between px-6 py-5 border-b border-rose-100">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-ink">Notifications</h3>
            {unreadCount > 0 && (
              <span className="bg-rose-500 text-white text-xs font-bold px-2.5 py-0.5 rounded-full">
                {unreadCount} new
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-ink-muted hover:text-ink p-1 rounded-lg hover:bg-rose-50 transition cursor-pointer">
            <FiX className="w-5 h-5" />
          </button>
        </div>

        {notifications.length > 0 && (
          <div className="flex justify-between items-center px-6 py-2.5 bg-blush-50 border-b border-rose-100 text-xs">
            <button onClick={markAllAsRead} className="text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1 cursor-pointer">
              <FiCheck /> Mark all read
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
          {loading && notifications.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-ink-muted text-sm">Loading...</div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-12 text-ink-muted text-sm flex flex-col items-center gap-2">
              <span className="text-3xl">🔔</span>
              <p>You have no notifications yet.</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                className={`bg-blush-50 hover:bg-rose-50 border border-rose-100 rounded-2xl p-4 transition-all flex flex-col gap-1.5 border-l-4 ${
                  n.priority === 'critical' ? 'border-l-rose-600' :
                  n.priority === 'high' ? 'border-l-orange-500' :
                  n.isRead ? 'border-l-rose-100' : 'border-l-pink-500'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <span className={`text-xs font-bold ${n.isRead ? 'text-ink-muted' : 'text-ink'}`}>{n.title}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {!n.isRead && (
                      <button onClick={() => markAsRead(n._id)} className="text-emerald-600 hover:bg-emerald-50 p-1 rounded" title="Mark as Read">
                        <FiCheck className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button onClick={() => deleteNotification(n._id)} className="text-ink-muted hover:text-rose-600 p-1 rounded" title="Delete">
                      <FiTrash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-ink-soft leading-relaxed">{n.message}</p>
                <div className="flex justify-between items-center mt-1 text-[10px] font-semibold text-ink-muted uppercase">
                  <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {n.priority !== 'normal' && <span className="text-rose-600">{n.priority}</span>}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-rose-100 bg-blush-50">
          <Link to="/notifications" onClick={onClose} className="btn-primary block text-center py-2.5 text-xs">
            Open Notification Center
          </Link>
        </div>
      </div>
    </div>
  );
}
