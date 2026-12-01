import { useEffect, useRef } from "react";
import { getApiBase } from "../config/env.js";

// React chỉ sở hữu host; các controller cũ sở hữu nội dung bên trong.
export default function LegacyPanels({ onReady, onError, onCartCount, onAccountRequired }) {
  const hostRef = useRef(null);
  const accountCallback = useRef(onAccountRequired);
  useEffect(() => { accountCallback.current = onAccountRequired; }, [onAccountRequired]);
  useEffect(() => {
    let active = true;
    let controller;
    async function boot() {
      try {
        const template = document.getElementById("legacy-panels-template");
        if (!(template instanceof HTMLTemplateElement)) throw new Error("Không tìm thấy giao diện tài khoản/giỏ hàng.");
        if (!hostRef.current) return;
        window.LAPTOPIA_API_BASE = getApiBase();
        hostRef.current.replaceChildren(template.content.cloneNode(true));
        const { createPanelsController } = await import("./panels-runtime.js");
        if (!active) return;
        controller = createPanelsController(hostRef.current, {
          onCartCount: count => { if (active) onCartCount(count); },
          onAccountRequired: message => { if (active) accountCallback.current(message); }
        });
        controller.start();
        onReady(controller);
      } catch (error) {
        if (active) onError(error.message || "Không thể khởi tạo chức năng mua hàng.");
      }
    }
    boot();
    return () => { active = false; controller?.dispose(); };
  }, [onReady, onError, onCartCount]);
  return <div ref={hostRef} />;
}
