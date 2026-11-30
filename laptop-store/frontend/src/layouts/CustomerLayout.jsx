import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "../components/customer/Header.jsx";
import Footer from "../components/customer/Footer.jsx";
import LegacyPanels from "../legacy/LegacyPanels.jsx";
import ErrorMessage from "../components/common/ErrorMessage.jsx";

export default function CustomerLayout() {
  const [controller, setController] = useState(null);
  const [bootError, setBootError] = useState("");
  const [profile, setProfile] = useState(null);
  const [cartCount, setCartCount] = useState(0);
  const [cartBusy, setCartBusy] = useState(false);
  const busy = useRef(false);
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" });
      else window.scrollTo({ top: 0, behavior: "auto" });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);
  const addToCart = useCallback(async id => {
    if (!controller || busy.current) return false;
    busy.current = true; setCartBusy(true);
    try { return await controller.addToCart(String(id)); }
    finally { busy.current = false; setCartBusy(false); }
  }, [controller]);
  const openCart = () => { if (!busy.current) controller?.openCart(); };
  return <>
    <Header cartBusy={cartBusy} controller={controller} cartCount={cartCount} profile={profile}/>
    <main className="customer-main">
      {bootError && <div className="page-width"><ErrorMessage title="Chưa khởi tạo được tài khoản và giỏ hàng" message={bootError} onRetry={() => window.location.reload()}/></div>}
      <Outlet context={{ addToCart, cartBusy, cartReady: Boolean(controller), openCart }}/>
    </main>
    <Footer cartBusy={cartBusy} controller={controller}/>
    <LegacyPanels onReady={setController} onError={setBootError} onCartCount={setCartCount} onSessionChange={setProfile}/>
  </>;
}
