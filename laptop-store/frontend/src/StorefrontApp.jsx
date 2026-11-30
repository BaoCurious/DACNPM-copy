import LegacyPage from "./LegacyPage.jsx";

export default function StorefrontApp() {
  return (
    <LegacyPage
      templateId="storefront-template"
      runtime="./storefront-runtime.js"
      apiBase={import.meta.env.VITE_API_BASE_URL}
    />
  );
}
