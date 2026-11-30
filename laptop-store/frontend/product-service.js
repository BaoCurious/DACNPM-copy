import { normalizeProduct } from "./src/utils/normalizeProduct.js";

(function () {
  const apiBase = (window.LAPTOPIA_API_BASE || "http://127.0.0.1:8000").replace(/\/$/, "");
  const productsEndpoint = window.LAPTOPIA_PRODUCTS_ENDPOINT || `${apiBase}/api/products/`;

  async function readJson(url, options = {}) {
    let response;
    try {
      response = await fetch(url, options);
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new Error("Không thể kết nối máy chủ. Kiểm tra kết nối rồi thử lại.");
    }
    const text = await response.text();
    let payload = {};
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error("Máy chủ trả về dữ liệu không đọc được.");
      }
    }
    if (!response.ok) {
      const message = payload.message || payload.detail || payload.error;
      const error = new Error(message || `Máy chủ trả lỗi ${response.status}.`);
      error.status = response.status;
      if (response.status === 404) error.message = message || "API sản phẩm chưa được triển khai hoặc không tìm thấy dữ liệu.";
      if (response.status === 401) error.message = message || "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại.";
      throw error;
    }
    return payload;
  }

  function buildListUrl(criteria) {
    const url = new URL(productsEndpoint, window.location.href);
    if (criteria.query) url.searchParams.set("q", criteria.query);
    if (criteria.sort && criteria.sort !== "relevance") url.searchParams.set("sort", criteria.sort);
    if (criteria.page > 1) url.searchParams.set("page", String(criteria.page));
    for (const [key, value] of Object.entries(criteria.filters || {})) {
      if (value === "") continue;
      for (const selected of String(value).split("|")) url.searchParams.append(key, selected);
    }
    return url;
  }

  async function listProducts(criteria, options = {}) {
    const response = await readJson(buildListUrl(criteria), { signal: options.signal });
    const payload = response?.data ?? response;
    const rawItems = Array.isArray(payload)
      ? payload
      : payload && (payload.results || payload.products || payload.items);
    if (!Array.isArray(rawItems)) throw new Error("API danh sách sản phẩm trả về cấu trúc không hợp lệ.");
    return {
      items: rawItems.map(normalizeProduct),
      count: Number.isFinite(Number(payload.count ?? payload.total)) ? Number(payload.count ?? payload.total) : null,
      next: Boolean(payload.next || payload.has_more),
      facets: payload.facets && typeof payload.facets === "object" ? payload.facets : {},
      filterFields: Array.isArray(payload.filter_fields) ? payload.filter_fields : [],
      sortOptions: Array.isArray(payload.sort_options) ? payload.sort_options : ["relevance"]
    };
  }

  async function getProduct(id, options = {}) {
    const configuredTemplate = window.LAPTOPIA_PRODUCT_DETAIL_ENDPOINT;
    const endpoint = configuredTemplate
      ? configuredTemplate.replace("{id}", encodeURIComponent(id))
      : `${productsEndpoint.replace(/\/$/, "")}/${encodeURIComponent(id)}/`;
    const response = await readJson(endpoint, { signal: options.signal });
    const payload = response?.data ?? response;
    return normalizeProduct(payload.product || payload);
  }

  window.LaptopStoreServices = {
    apiBase,
    readJson,
    listProducts,
    getProduct,
    normalizeProduct
  };
})();
