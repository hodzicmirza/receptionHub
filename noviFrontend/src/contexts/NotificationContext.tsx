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
  povezaniId?: number;
  povezaniTip?: string;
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
  const { jezik } = useI18n();

  // Fetch from backend API
  const fetchNotifications = async () => {
    // Ne zovi API dok korisnik nije prijavljen (ranije je login stranica dobijala 401 svake minute)
    if (!isTokenValid() || document.hidden) return;
    try {
      const response = await api.get('/Notifikacija');
      if (response.data) {
        const mapped: NotificationItem[] = response.data.map((n: any) => ({
          id: n.id.toString(),
          title: n.naslov,
          message: n.poruka,
          time: n.datumKreiranja,
          type: n.tip?.toLowerCase() === 'booking' ? 'booking' : 'info',
          read: n.procitana,
          povezaniId: n.povezaniId,
          povezaniTip: n.povezaniTip
        }));
        setNotifications(mapped);
      }
    } catch (error) {
      console.error("Greška pri dohvaćanju notifikacija", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Osvježi svake minute i odmah pri povratku na tab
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
  }, [jezik]);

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
      await api.put(`/Notifikacija/${id}/procitaj`);
    } catch (e) {
      console.error(e);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/Notifikacija/procitaj-sve');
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
