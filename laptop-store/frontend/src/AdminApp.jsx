import LegacyPage from "./LegacyPage.jsx";

export default function AdminApp() {
  return (
    <LegacyPage
      templateId="admin-template"
      runtime="./admin-runtime.js"
      apiBase={import.meta.env.VITE_API_BASE_URL}
      className="admin-app-root"
    />
  );
}
