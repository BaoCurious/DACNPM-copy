import formatCurrency from "../../utils/formatCurrency.js";
import { canBuy } from "../../utils/catalog.js";
import VariantSelector from "./VariantSelector.jsx";
export default function ProductInfo({ product, selected, selectedIndex, onVariantChange, validVariant, cart }) {
  const available = validVariant && canBuy(selected);
  return <section className="react-product-info">
    <span className="product-brand">{[selected.brand, ...selected.category].filter(Boolean).join(" · ")}</span>
    <h1>{selected.name}</h1><p className="react-sku">SKU: {selected.id}</p>
    {selected.rating !== null && <p className="rating-line">★ {selected.rating}{selected.reviewCount !== null && ` (${selected.reviewCount} đánh giá)`}</p>}
    <p className="react-detail-price">{formatCurrency(selected.price)}</p>
    {Number.isFinite(selected.originalPrice) && Number.isFinite(selected.price) && selected.originalPrice > selected.price && <p className="product-old-price">{formatCurrency(selected.originalPrice)}</p>}
    <VariantSelector variants={product.variants} selectedIndex={selectedIndex} onChange={onVariantChange}/>
    <p className="product-stock">{!validVariant ? "Biến thể không có mã hợp lệ." : !Number.isFinite(selected.stock) ? "Chưa có thông tin tồn kho." : selected.stock > 0 ? `Còn hàng: ${selected.stock}` : "Sản phẩm hiện hết hàng."}</p>
    <p className="product-modal__description">{selected.description || "Chưa có mô tả cho sản phẩm này."}</p>
    {selected.specs.length > 0 && <><h2>Thông số kỹ thuật</h2><div className="product-spec-list">{selected.specs.map((spec, i) => <span key={i}>{spec}</span>)}</div></>}
    <div className="react-detail-actions"><button type="button" className="button button--primary" disabled={!available || !cart.cartReady || cart.cartBusy} onClick={() => cart.addToCart(selected.id)}>{cart.cartBusy ? "Đang xử lý…" : available ? "Thêm vào giỏ hàng →" : "Chưa thể mua sản phẩm"}</button>
    <button type="button" className="button button--outline" disabled={!cart.cartReady || cart.cartBusy} onClick={cart.openCart}>Xem giỏ hàng</button></div>
  </section>;
}
