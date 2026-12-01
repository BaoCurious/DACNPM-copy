import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import useAuth from "../../hooks/useAuth.js";
import useCart from "../../hooks/useCart.js";
import Breadcrumb from "../../components/customer/Breadcrumb.jsx";
import CartSummary from "../../components/cart/CartSummary.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import LoadingSkeleton from "../../components/common/LoadingSkeleton.jsx";
import { checkoutPayload } from "../../utils/orders.js";
export default function Checkout() {
  const cart = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [fields, setFields] = useState({ receiver_name: [user?.last_name, user?.first_name].filter(Boolean).join(" "), phone: "", address: "", note: "" });
  const [validation, setValidation] = useState("");
  const change = event => setFields(prev => ({ ...prev, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault();
    if (!cart.canCheckout || lock.current) return;
    setValidation("");
    let data;
    try { data = checkoutPayload(fields); }
    catch (error) { setValidation(error.message); return; }
    lock.current = true;
    try {
      const id = await cart.placeOrder(data);
      if (id && mounted.current) navigate("/orders", { replace: true, state: { placedOrderId: id } });
    } finally { lock.current = false; }
  }
  return <section className="react-commerce-page page-width"><Breadcrumb items={[{ label: "Giỏ hàng", to: "/cart" }, { label: "Đặt hàng" }]}/><div className="react-commerce-heading"><div><span className="section-kicker">THÔNG TIN GIAO HÀNG</span><h1>Đặt hàng COD</h1></div><Link className="text-link" to="/cart">← Về giỏ hàng</Link></div>
    {cart.loading && <LoadingSkeleton message="Đang xác minh giỏ hàng…"/>}
    {cart.error && <ErrorMessage title="Chưa xác minh được giỏ hàng" message={cart.error} onRetry={cart.busy ? undefined : cart.refresh}/>}
    {cart.guestCount > 0 && <div className="react-cart-alert">Bạn vẫn còn giỏ tạm chưa gộp. <Link to="/cart">Về giỏ hàng để xử lý</Link>.</div>}
    {cart.checkoutUncertain && <div className="react-cart-alert" role="alert"><strong>Chưa xác nhận được kết quả lần đặt hàng trước.</strong><p>Không gửi lại ngay. Hãy kiểm tra lịch sử và giỏ tài khoản trước.</p><Link to="/orders">Mở lịch sử đơn</Link><button type="button" disabled={cart.busy} className="button button--outline" onClick={cart.acknowledgeUncertain}>Tôi đã kiểm tra, tải lại giỏ</button></div>}
    {cart.verified && !cart.items.length && <div className="react-cart-empty"><p>Giỏ hàng không có sản phẩm để đặt.</p><Link to="/laptops" className="button button--primary">Chọn laptop</Link></div>}
    <div className="react-cart-grid"><form className="react-checkout-form" onSubmit={submit}><h2>Thông tin người nhận</h2><fieldset disabled={cart.busy}><label htmlFor="checkout-name">Họ tên người nhận</label><input id="checkout-name" name="receiver_name" maxLength={200} autoComplete="name" required value={fields.receiver_name} onChange={change}/><label htmlFor="checkout-phone">Số điện thoại</label><input id="checkout-phone" name="phone" maxLength={30} type="tel" autoComplete="tel" required value={fields.phone} onChange={change}/><label htmlFor="checkout-address">Địa chỉ nhận hàng</label><textarea id="checkout-address" name="address" maxLength={500} autoComplete="street-address" rows={3} required value={fields.address} onChange={change}/><label htmlFor="checkout-note">Ghi chú (không bắt buộc)</label><textarea id="checkout-note" name="note" maxLength={2000} rows={2} value={fields.note} onChange={change}/><div className="react-payment"><strong>Phương thức thanh toán</strong><span>Thanh toán khi nhận hàng (COD)</span></div></fieldset>
    {validation && <p role="alert" className="react-cart-warning">{validation}</p>}
    {cart.notice?.type === "error" && <p role="alert" className="react-cart-warning">{cart.notice.text}</p>}
    <button className="button button--primary" type="submit" disabled={!cart.canCheckout || cart.mode !== "account"}>{cart.busy ? "Đang kiểm tra…" : "Xác nhận đặt hàng →"}</button></form><CartSummary cart={cart} checkout/></div>
  </section>;
}
