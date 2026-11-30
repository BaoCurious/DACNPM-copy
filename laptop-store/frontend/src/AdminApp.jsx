import LegacyPage from "./LegacyPage.jsx";

const loadAdmin = () => import("./admin-runtime.js");

export default function AdminApp() {
  return (
    <LegacyPage
      templateId="admin-template"
      loadRuntime={loadAdmin}
      className="admin-app-root"
    />
  );
}
