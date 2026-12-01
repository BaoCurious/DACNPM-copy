import useCart from "../../hooks/useCart.js";
export default function CartNotice() {
  const { notice, dismissNotice } = useCart();
  if (!notice) return null;
  return <div className={`react-cart-notice react-cart-notice--${notice.type}`} role={notice.type === "error" ? "alert" : "status"}><span>{notice.text}</span><button type="button" onClick={dismissNotice} aria-label="Đóng thông báo">×</button></div>;
}
