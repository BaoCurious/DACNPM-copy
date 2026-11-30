import { useLayoutEffect } from "react";
import { useNavigate } from "react-router-dom";
import LegacyPage from "./LegacyPage.jsx";
import { setLegacyNavigator } from "./routes/legacyNavigation.js";

// Import tĩnh về đường dẫn để Vite phân tích khi build.
const loadStorefront = () => import("./storefront-runtime.js");

export default function StorefrontApp() {
  const navigate = useNavigate();

  useLayoutEffect(() => {
    setLegacyNavigator(navigate);
    return () => setLegacyNavigator(null);
  }, [navigate]);

  return (
    <LegacyPage
      templateId="storefront-template"
      loadRuntime={loadStorefront}
    />
  );
}
