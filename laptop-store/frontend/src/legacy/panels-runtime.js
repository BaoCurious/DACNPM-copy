// Các controller A còn được sử dụng cho đến đợt 3–4.
import "../../product-service.js";
import "../../core.js";
import "../../router.js";
import "../../catalog-controller.js";
import "../../cart-controller.js";
import "../../account-controller.js";
import "../../order-controller.js";

export function createPanelsController(host, callbacks) {
  const listeners = new AbortController();
  class PanelsController extends window.LaptopStore.OrderController {
    constructor() {
      super();
      this.onCartCount = callbacks.onCartCount;
      this.onSessionChange = callbacks.onSessionChange;
    }
    // Không truy cập filter hoặc detail React.
    isAnyPanelOpen() {
      return this.cartDrawer.classList.contains("is-open") ||
        [...host.querySelectorAll(".account-modal,.checkout-modal,.orders-modal")].some(el => !el.hidden);
    }
    closeAll() {
      this.closeCart();
      for (const id of ["#account-modal", "#checkout-modal", "#orders-modal"]) this.closeDialog(id);
      this.updateOverlay();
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
          if (item.product.stock !== null && next > item.product.stock) {
            this.showToast("Số lượng vượt quá tồn kho hiện tại.", "error");
            return;
          }
          this.updateCartItem(item.product.id, next);
        } else {
          const remove = event.target.closest("[data-remove-cart]");
          if (remove) this.updateCartItem(remove.dataset.removeCart, 0);
        }
      });
      on("#checkout-button", "click", () => this.openCheckout());
      on("#clear-cart-button", "click", () => this.clearCart());
      on("#retry-cart", "click", () => this.loadCart());
      on("[data-account-mode]", "click", event => this.setAccountMode(event.currentTarget.dataset.accountMode));
      on("#account-form", "submit", event => this.submitAccount(event));
      on("#profile-form", "submit", event => this.saveProfile(event));
      on("#password-form", "submit", event => this.changePassword(event));
      on("#logout-button", "click", () => this.logout());
      on("#open-admin-button", "click", () => { window.location.href = "/admin.html"; });
      on("#view-orders-button", "click", () => this.openOrders());
      on("#checkout-form", "submit", event => this.submitOrder(event));
      on("#orders-content", "click", event => {
        if (event.target.id === "retry-orders") return this.loadOrders();
        const button = event.target.closest("[data-order-id]");
        if (button && !button.disabled) this.loadOrderDetail(button.dataset.orderId, button);
      });
      on("[data-close-drawer]", "click", () => this.closeCart());
      on("[data-close-account]", "click", () => this.closeDialog("#account-modal"));
      on("[data-close-checkout]", "click", () => this.closeDialog("#checkout-modal"));
      on("[data-close-orders]", "click", () => this.closeDialog("#orders-modal"));
      on("#overlay", "click", () => this.closeAll());
      document.addEventListener("keydown", event => {
        if (event.key === "Escape" && this.isAnyPanelOpen()) this.closeAll();
      }, { signal: listeners.signal });
    }
    start() {
      this.bind();
      this.onSessionChange(null);
      if (this.state.token) this.loadProfile();
      // Không tự gọi cart API khi vừa mở trang: backend A chưa có API này.
      if (!this.state.token) this.onCartCount(this.state.guestCart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0));
    }
    dispose() {
      listeners.abort();
      document.body.classList.remove("is-locked");
    }
  }
  return new PanelsController();
}
