import { useEffect, useState } from "react";

export default function LegacyPage({ templateId, runtime, apiBase, className = "" }) {
  const [markup, setMarkup] = useState("");
  const [bootError, setBootError] = useState("");

  useEffect(() => {
    const template = document.getElementById(templateId);
    if (!template) {
      setBootError(`Không tìm thấy giao diện ${templateId}.`);
      return;
    }
    setMarkup(template.innerHTML);
  }, [templateId]);

  useEffect(() => {
    if (!markup) return;
    window.LAPTOPIA_API_BASE = apiBase || window.LAPTOPIA_API_BASE || "http://127.0.0.1:8000";
    import(runtime).catch((error) => {
      console.error("Không thể khởi chạy ứng dụng:", error);
      setBootError(error.message || "Không thể khởi chạy ứng dụng.");
    });
  }, [apiBase, markup, runtime]);

  if (bootError) {
    return <main className="app-boot-error" role="alert">{bootError}</main>;
  }

  return <div className={className} dangerouslySetInnerHTML={{ __html: markup }} />;
}
