import { useState } from "react";
import { Link, useOutletContext, useParams } from "react-router-dom";
import useProductDetail from "../../hooks/useProductDetail.js";
import Breadcrumb from "../../components/customer/Breadcrumb.jsx";
import ProductGallery from "../../components/product/ProductGallery.jsx";
import ProductInfo from "../../components/product/ProductInfo.jsx";
import LoadingSkeleton from "../../components/common/LoadingSkeleton.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";
import { resolveVariant, variantId } from "../../utils/catalog.js";

function DetailContent({ product, cart }) {
  const firstValid = product.variants.findIndex(variant => variantId(variant));
  const [index, setIndex] = useState(firstValid < 0 ? 0 : firstValid);
  const variant = product.variants[index];
  const selected = resolveVariant(product, variant);
  const validVariant = !product.variants.length || Boolean(variantId(variant));
  return <div className="react-detail-grid"><ProductGallery key={`${product.id}:${index}`} images={selected.images} name={selected.name}/><ProductInfo product={product} selected={selected} selectedIndex={index} onVariantChange={setIndex} validVariant={validVariant} cart={cart}/></div>;
}
export default function ProductDetail() {
  const { id } = useParams();
  const cart = useOutletContext();
  const { product, loading, error, retry } = useProductDetail(id);
  return <section className="react-detail page-width"><Breadcrumb items={[{ label: "Laptop", to: "/laptops" }, { label: product?.name || "Chi tiết laptop" }]}/><Link className="text-link" to="/laptops">← Quay lại danh sách</Link>
    {loading && <LoadingSkeleton message="Đang tải chi tiết sản phẩm…"/>}
    {error && <ErrorMessage title="Không tải được thông tin laptop." message={error} onRetry={retry}/>}
    {product && <DetailContent key={product.id} product={product} cart={cart}/>}
  </section>;
}
