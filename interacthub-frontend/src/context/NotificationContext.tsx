import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  onConnectionStateChange,
  onReceiveNotification,
  type NotificationSignalDto,
} from "../services/websocketService";

export interface NotificationData {
  id?: string;
  toUserId?: string;
  senderId?: string;
  notificationType?: string;
  postId?: string;
  referenceId?: string | null;
  message?: string;
  timestamp?: string;
  isRead?: boolean;
}

interface NotificationContextType {
  notifications: NotificationData[];
  addNotification: (notification: NotificationData) => void;
  clearNotifications: () => void;
  isConnected: boolean;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

function mapSignalToNotificationData(signal: NotificationSignalDto): NotificationData {
  return {
    id: signal.id,
    senderId: signal.triggeredBy?.id,
    notificationType: signal.type,
    referenceId: signal.referenceId,
    postId: signal.referenceId ?? undefined,
    message: signal.content,
    timestamp: signal.createdAt,
    isRead: signal.read,
  };
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  const addNotification = useCallback((notification: NotificationData) => {
    setNotifications((prev) => [notification, ...prev]);
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  useEffect(() => {
    const unsubConn = onConnectionStateChange((connected) => {
      setIsConnected(connected);
    });

    const unsubNoti = onReceiveNotification((signal) => {
      const mapped = mapSignalToNotificationData(signal);
      setNotifications((prev) => [mapped, ...prev]);
    });

    return () => {
      unsubConn();
      unsubNoti();
    };
  }, []);

  return (
    <NotificationContext.Provider value={{ notifications, addNotification, clearNotifications, isConnected }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotifications must be used within NotificationProvider");
  }
  return context;
};

export default NotificationContext;
