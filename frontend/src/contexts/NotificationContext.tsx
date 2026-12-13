import React, { createContext, useContext, useState, useEffect } from "react";
import api from "@/services/api";
import { isTokenValid } from "@/services/authService";
import { useI18n } from "@/i18n";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  type: "booking" | "info" | "warning";
  read: boolean;
  relatedId?: number;
  relatedType?: string;
}

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  addNotification: (title: string, message: string, type?: "booking" | "info" | "warning") => void;
  markAllAsRead: () => void;
  markAsRead: (id: string) => void;
  clearAll: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return context;
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const { language } = useI18n();

  // Fetch from backend API
  const fetchNotifications = async () => {
    // Do not call the API until the user is signed in (the login page used to get a 401 every minute)
    if (!isTokenValid() || document.hidden) return;
    try {
      const response = await api.get('/Notification');
      if (response.data) {
        const mapped: NotificationItem[] = response.data.map((n: any) => ({
          id: n.id.toString(),
          title: n.title,
          message: n.message,
          time: n.createdAt,
          type: n.type?.toLowerCase() === 'booking' ? 'booking' : 'info',
          read: n.isRead,
          relatedId: n.relatedId,
          relatedType: n.relatedType
        }));
        setNotifications(mapped);
      }
    } catch (error) {
      console.error("Error loading notifications", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Refresh every minute and right away when the tab gets focus again
    const interval = setInterval(fetchNotifications, 60000);
    const onVisible = () => { if (!document.hidden) fetchNotifications(); };
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const saveNotifications = async (items: NotificationItem[]) => {
    // For local immediate state update
    setNotifications(items);
  };

  const addNotification = (
    title: string,
    message: string,
    type: "booking" | "info" | "warning" = "info"
  ) => {
    const newItem: NotificationItem = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      message,
      time: new Date().toISOString(),
      type,
      read: false,
    };
    saveNotifications([newItem, ...notifications]);
  };

  const markAsRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      await api.put(`/Notification/${id}/read`);
    } catch (e) {
      console.error(e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/Notification/read-all');
      const updated = notifications.map((n) => ({ ...n, read: true }));
      setNotifications(updated);
    } catch (e) {
      console.error(e);
    }
  };

  const clearAll = () => {
    saveNotifications([]);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAllAsRead,
        markAsRead,
        clearAll,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
