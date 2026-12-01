import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Header from "../components/customer/Header.jsx";
import Footer from "../components/customer/Footer.jsx";
import LegacyPanels from "../legacy/LegacyPanels.jsx";
import ErrorMessage from "../components/common/ErrorMessage.jsx";

import useAuth from "../hooks/useAuth.js";

export default function CustomerLayout() {
  const [controller, setController] = useState(null);
  const [bootError, setBootError] = useState("");
  const auth = useAuth();
  const navigate = useNavigate();
  const [cartCount, setCartCount] = useState(0);
  const [cartBusy, setCartBusy] = useState(false);
  const busy = useRef(false);
  const { pathname, search, hash } = useLocation();
  const { status, user, source } = auth;
  const ready = Boolean(controller) && (status === "authenticated" || status === "anonymous");
  useEffect(() => { controller?.syncSession({ status, user, source }); }, [controller, status, user, source]);
  const accountRequired = message => navigate("/login", { state: { message, returnTo: pathname + search + hash } });
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
      else window.scrollTo({ top: 0, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  const addToCart = useCallback(async id => {
    if (!ready || busy.current) return false;
    busy.current = true; setCartBusy(true);
    try { return await controller.addToCart(String(id)); }
    finally { busy.current = false; setCartBusy(false); }
  }, [controller, ready]);
  const openCart = () => { if (ready && !busy.current) controller?.openCart(); };
  const openOrders = () => { if (ready) controller?.openOrders(); };
  return <>
    <Header cartBusy={cartBusy} controller={ready ? controller : null} cartCount={cartCount}/>
    <main className="customer-main">
      {bootError && <div className="page-width"><ErrorMessage title="Chưa khởi tạo được tài khoản và giỏ hàng" message={bootError} onRetry={() => window.location.reload()}/></div>}
      <Outlet context={{ addToCart, cartBusy, cartReady: ready, openCart, openOrders }}/>
    </main>
    <Footer cartBusy={cartBusy} controller={ready ? controller : null}/>
    <LegacyPanels onReady={setController} onError={setBootError} onCartCount={setCartCount} onAccountRequired={accountRequired}/>
  </>;
}
