import { memo, useEffect, useRef, useState } from "react";
import { getApiBase } from "./config/env.js";

// Cầu nối tạm trong giai đoạn React hóa. React sở hữu host,
// controller cũ sở hữu DOM bên trong host.
const LegacyPage = memo(function LegacyPage({
  templateId,
  loadRuntime,
  className = ""
}) {
  const hostRef = useRef(null);
  const [bootError, setBootError] = useState("");

  useEffect(() => {
    let active = true;

    async function boot() {
      try {
        const template = document.getElementById(templateId);
        if (!(template instanceof HTMLTemplateElement)) {
          throw new Error(`Không tìm thấy giao diện ${templateId}.`);
        }
        if (!hostRef.current) return;
        window.LAPTOPIA_API_BASE = getApiBase();
        hostRef.current.replaceChildren(template.content.cloneNode(true));
        await loadRuntime();
      } catch (error) {
        console.error("Không thể khởi chạy ứng dụng:", error);
        if (active) setBootError(error.message || "Không thể khởi chạy ứng dụng.");
      }
    }

    boot();
    return () => { active = false; };
  }, [templateId, loadRuntime]);

  if (bootError) {
    return <main className="app-boot-error" role="alert">{bootError}</main>;
  }

  return <div ref={hostRef} className={className} />;
});

export default LegacyPage;
