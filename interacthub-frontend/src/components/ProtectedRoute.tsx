import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getStoredAuth } from "../services/authService";

/**
 * Bảo vệ toàn bộ các route con cần authentication.
 * Nếu chưa đăng nhập (không có token trong localStorage) thì
 * redirect về /Login, đồng thời lưu lại URL hiện tại vào state để
 * sau khi đăng nhập xong có thể quay lại đúng trang.
 */
const ProtectedRoute = () => {
  const location = useLocation();
  const auth = getStoredAuth();
  const token = auth?.token || auth?.accessToken;

  if (!token) {
    return <Navigate to="/Login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
