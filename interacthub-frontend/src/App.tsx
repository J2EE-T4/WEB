import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { useEffect } from "react";
import MainLayout from "./layouts/MainLayout";
import { LoginPages, Home, Profile, Notifications, Friends, Moderation } from "./pages";
import SearchPage from "./pages/Search";
import ChatPage from "./pages/Chat";
import FriendsList from "./pages/Friends/FriendsList";
import FriendRequests from "./pages/Friends/FriendsRequest";
import PeopleYouMayKnow from "./pages/Friends/PeopleYouMayKnow";
import EditAccount from "./pages/Settings/EditAccount";
import { ThemeProvider } from "./context/ThemeContext";
import { createWebSocketConnection } from "./services/websocketService";
import { getStoredAuth } from "./services/authService";
import ToastContainer from "./components/Notifications/ToastContainer";
import { useNotifications } from "./context/NotificationContext";

function AppContent() {
  const { notifications } = useNotifications();

  useEffect(() => {
    const initWebSocket = async () => {
      try {
        const auth = getStoredAuth();
        const token = auth?.token || auth?.accessToken;
        if (token) {
          await createWebSocketConnection(token);
        }
      } catch (err) {
        console.error("Lỗi khi khởi tạo WebSocket:", err);
      }
    };

    void initWebSocket();
  }, []);

  return (
    <>
      <Routes>
        <Route path="/Login" element={<LoginPages />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/Home" element={<Home />}>
              <Route path=":postId" element={<Home />} />
              <Route path="stories/:userId/:storyId" element={<Home />} />
            </Route>
            <Route path="/Profile" element={<Profile />} />
            <Route path="/Profile/:userId" element={<Profile />} />
            <Route path="/settings/edit-information" element={<EditAccount />} />
            <Route path="/Notifications" element={<Notifications />} />
            <Route path="/admin/moderation" element={<Moderation />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/friends/list" element={<FriendsList />} />
            <Route path="/friends/requests" element={<FriendRequests />} />
            <Route path="/friends/suggest" element={<PeopleYouMayKnow />} />
            <Route path="/edit" element={<EditAccount />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/search" element={<SearchPage />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/Login" replace />} />
        <Route path="*" element={<div className="p-10 text-center">404 - Không tìm thấy trang này</div>} />
      </Routes>

      <ToastContainer notifications={notifications} />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
