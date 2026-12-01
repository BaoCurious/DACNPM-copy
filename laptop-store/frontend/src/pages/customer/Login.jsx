import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";
import AuthShell from "../../components/customer/AuthShell.jsx";
import AuthMessage from "../../components/customer/AuthMessage.jsx";
import LoginForm from "../../components/customer/LoginForm.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import { safeReturnTo } from "../../utils/permissions.js";
export default function Login() {
  const auth = useAuth();
  const { state } = useLocation();
  const navigate = useNavigate();
  const returnTo = safeReturnTo(state?.returnTo);
  if (auth.isAuthenticated) return <Navigate to={returnTo} replace/>;
  return <AuthShell title="Đăng nhập" description="Chào mừng bạn trở lại LaptopStore.">
    <AuthMessage success={state?.registered ? "Đăng ký thành công. Hãy đăng nhập để tiếp tục." : auth.notice === "Đã đăng xuất." ? auth.notice : ""} error={state?.message || (auth.notice === "Đã đăng xuất." ? "" : auth.notice)}/>
    {auth.isLoading ? <p role="status">Đang xác minh phiên…</p> : auth.status === "error" ? <><ErrorMessage message={auth.error} onRetry={auth.refreshSession}/><button className="button button--outline" onClick={() => auth.logout()}>Xóa phiên cũ</button></> : <LoginForm username={state?.username} onSuccess={() => navigate(returnTo, { replace: true })}/>}
    <p>Chưa có tài khoản? <Link to="/register" state={{ returnTo }}>Đăng ký ngay</Link></p>
  </AuthShell>;
}
