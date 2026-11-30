let navigator = null;

// Cầu nối tạm thời: React Router quản lý history khi chạy qua Vite.
export function setLegacyNavigator(nextNavigator) {
  navigator = nextNavigator;
}

export function navigateLegacy(url, { replace = false } = {}) {
  if (navigator && window.location.protocol !== "file:") {
    navigator(url, { replace });
    return;
  }
  // Giữ cơ chế dự phòng của controller cũ.
  if (replace) window.history.replaceState({}, "", url);
  else window.history.pushState({}, "", url);
}
