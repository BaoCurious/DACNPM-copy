// Cart and order UI stay legacy until phase 4. AuthContext owns the session.
import "../../product-service.js";
import "../../core.js";
import "../../router.js";
import "../../catalog-controller.js";
import "../../cart-controller.js";
import "../../account-controller.js"; // OrderController still inherits this class.
import "../../order-controller.js";
import api, { getApiErrorMessage } from "../services/api.js";
import { session } from "../services/session.js";

export function createPanelsController(host, callbacks) {
  const listeners = new AbortController();
  class PanelsController extends window.LaptopStore.OrderController {
    constructor() {
      super();
      this.onCartCount = callbacks.onCartCount;
      this.identity = undefined;
      this.sessionReady = false;
      this.merging = false;
      this.state.token = null;
      this.state.refresh = null;
      this.state.profile = null;
    }
    // All legacy API calls now pass through the same refresh interceptor.
    async apiRequest(path, options = {}) {
      if (!this.sessionReady) throw new Error("Đang xác minh phiên. Vui lòng thử lại.");
      const epoch = session.read().epoch;
      if (this.identity !== epoch) throw new Error("Phiên đã thay đổi. Vui lòng thử lại.");
      try {
        const result = await api.request({ url: path, method: options.method || "GET", data: options.body ? JSON.parse(options.body) : undefined, skipAuth: !this.state.token, authEpoch: epoch, signal: listeners.signal });
        if (epoch !== session.read().epoch) throw new Error("Phiên đã thay đổi.");
        return result.data;
      } catch (error) {
        const wrapped = new Error(getApiErrorMessage(error));
        wrapped.status = error.response?.status;
        throw wrapped;
      }
    }
    isAnyPanelOpen() {
      return this.cartDrawer.classList.contains("is-open") || [...host.querySelectorAll(".checkout-modal,.orders-modal")].some(el => !el.hidden);
    }
    closeAll() {
      this.closeCart();
      for (const id of ["#checkout-modal", "#orders-modal"]) this.closeDialog(id);
      this.updateOverlay();
    }
    openAccount(message = "") {
      this.closeAll();
      callbacks.onAccountRequired(message);
    }
    // No legacy profile/modal calls. AuthContext is the only session owner.
    clearSession() { session.clear("expired"); }
    async syncSession(auth) {
      const current = session.read();
      const ready = auth.status === "authenticated" || auth.status === "anonymous";
      this.sessionReady = ready;
      if (!ready) { this.closeAll(); return; }
      const changed = this.identity !== current.epoch;
      this.state.token = auth.status === "authenticated" ? current.access : null;
      this.state.refresh = auth.status === "authenticated" ? current.refresh : null;
      this.state.profile = auth.user || null;
      if (!changed) return;
      this.identity = current.epoch;
      this.state.pendingCheckout = false;
      this.closeAll();
      host.querySelector("#orders-content").replaceChildren();
      host.querySelector("#checkout-form").reset();
      this.state.cartItems = [];
      this.state.cartTotal = null;
      this.state.cartLoading = false;
      this.state.guestCart = this.readStorage("guest_cart", []);
      this.renderCart();
      if (!this.state.token) {
        this.onCartCount(this.state.guestCart.reduce((n, item) => n + (Number(item.quantity) || 0), 0));
        return;
      }
      // Only attempt automatic merge on a newly authenticated session.
      // Keep the guest cart if the backend does not yet implement this API.
      if (auth.source === "login" && this.state.guestCart.length) {
        this.merging = true;
        try {
          await this.mergeGuestCart();
          if (this.identity === current.epoch) this.showToast("Đã gộp giỏ hàng khách.", "success");
        } catch (error) {
          if (this.identity === current.epoch) this.showToast(`Chưa thể gộp giỏ: ${error.message}. Giỏ tạm vẫn được giữ.`, "error");
        } finally { this.merging = false; }
      }
    }
    async addToCart(id) {
      if (!this.sessionReady || this.merging) { this.showToast("Đang xác minh phiên hoặc gộp giỏ. Vui lòng thử lại.", "error"); return false; }
      return super.addToCart(id);
    }
    openCart() {
      if (!this.sessionReady || this.merging) { this.showToast("Đang xác minh phiên hoặc gộp giỏ. Vui lòng thử lại.", "error"); return; }
      return super.openCart();
    }
    openCheckout() {
      if (!this.state.cartItems.length) { this.showToast("Giỏ hàng đang trống.", "error"); return; }
      if (!this.state.token) {
        this.openAccount("Đăng nhập trước khi đặt hàng, sau đó mở lại giỏ để kiểm tra đơn.");
        return;
      }
      super.openCheckout();
    }
    openOrders() {
      if (!this.sessionReady) return;
      if (!this.state.token) { this.openAccount("Vui lòng đăng nhập để xem lịch sử đơn hàng."); return; }
      super.openOrders();
    }
    bind() {
      const on = (selector, event, handler) => {
        host.querySelectorAll(selector).forEach(el => el.addEventListener(event, handler, { signal: listeners.signal }));
      };
      on("#cart-items", "click", event => {
        const quantity = event.target.closest("[data-cart-quantity]");
        if (quantity) {
          const item = this.state.cartItems.find(row => row.product.id === quantity.dataset.id);
          if (!item) return;
          const next = item.quantity + Number(quantity.dataset.cartQuantity);
          if (item.product.stock !== null && next > item.product.stock) { this.showToast("Số lượng vượt quá tồn kho hiện tại.", "error"); return; }
          this.updateCartItem(item.product.id, next);
        } else {
          const remove = event.target.closest("[data-remove-cart]");
          if (remove) this.updateCartItem(remove.dataset.removeCart, 0);
        }
      });
      on("#checkout-button", "click", () => this.openCheckout());
      on("#clear-cart-button", "click", () => this.clearCart());
      on("#retry-cart", "click", () => this.loadCart());
      on("#checkout-form", "submit", event => this.submitOrder(event));
      on("#orders-content", "click", event => {
        if (event.target.id === "retry-orders") return this.loadOrders();
        const button = event.target.closest("[data-order-id]");
        if (button && !button.disabled) this.loadOrderDetail(button.dataset.orderId, button);
      });
      on("[data-close-drawer]", "click", () => this.closeCart());
      on("[data-close-checkout]", "click", () => this.closeDialog("#checkout-modal"));
      on("[data-close-orders]", "click", () => this.closeDialog("#orders-modal"));
      on("#overlay", "click", () => this.closeAll());
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && this.isAnyPanelOpen()) this.closeAll();
      }, { signal: listeners.signal });
    }
    start() { this.bind(); }
    dispose() { listeners.abort(); document.body.classList.remove("is-locked"); }
  }
  return new PanelsController();
}
