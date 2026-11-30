import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useProducts from "../../hooks/useProducts.js";
import { fieldName, fieldLabel, normalizeOptions, validatePrice } from "../../utils/catalog.js";
import formatCurrency from "../../utils/formatCurrency.js";
import Breadcrumb from "../../components/customer/Breadcrumb.jsx";
import FilterPanel from "../../components/product/FilterPanel.jsx";
import FilterChip from "../../components/product/FilterChip.jsx";
import SortSelect from "../../components/product/SortSelect.jsx";
import Pagination from "../../components/product/Pagination.jsx";
import ProductGrid from "../../components/product/ProductGrid.jsx";
import LoadingSkeleton from "../../components/common/LoadingSkeleton.jsx";
import EmptyState from "../../components/common/EmptyState.jsx";
import ErrorMessage from "../../components/common/ErrorMessage.jsx";

// Các tham số mà API Django hiện tại hỗ trợ. Không gửi tùy ý tham số URL.
const knownFields = ["brand", "category", "min_price", "max_price"];
export default function CatalogPage({ cart, search = false, home = false, children }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const query = home ? "" : (params.get("q") || "").trim();
  const requestedSort = params.get("sort") || "relevance";
  const sort = home || !["relevance", "price_asc", "price_desc", "name_asc"].includes(requestedSort) ? "relevance" : requestedSort;
  const filters = home ? {} : Object.fromEntries(knownFields.filter(name => params.get(name)).map(name => [name, params.get(name)]));
  const priceError = validatePrice(filters.min_price || "", filters.max_price || "");
  const data = useProducts({ query, filters, sort, enabled: !priceError });
  const [filterOpen, setFilterOpen] = useState(false);
  useEffect(() => {
    if (!filterOpen) return;
    const close = event => { if (event.key === "Escape") setFilterOpen(false); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [filterOpen]);
  function change(patch) {
    const next = new URLSearchParams(home ? "" : params);
    for (const [key, value] of Object.entries(patch)) {
      if (!value || (key === "sort" && value === "relevance")) next.delete(key); else next.set(key, value);
    }
    next.delete("page");
    if (home) navigate(`/laptops${next.size ? `?${next}` : ""}`);
    else setParams(next);
  }
  function clear() {
    if (home) navigate("/laptops");
    else { const next = new URLSearchParams(); if (query) next.set("q", query); setParams(next); }
  }
  function chipLabel(name, value) {
    if (name === "min_price" || name === "max_price") return `${fieldLabel(name)}: ${formatCurrency(Number(value))}`;
    const field = data.filterFields.find(entry => fieldName(entry) === name) || name;
    const label = normalizeOptions(data.facets[name] || data.facets[`${name}s`]).find(option => option.value === value)?.label || value;
    return `${fieldLabel(field)}: ${label}`;
  }
  const title = home ? "Khám phá laptop" : search && query ? `Kết quả tìm kiếm: “${query}”` : "Danh sách laptop";
  return <>
    {children?.(data)}
    <section className="products-section react-catalog" id="products"><div className="page-width">
      {!home && <Breadcrumb items={[{ label: search && query ? "Laptop" : title, to: search && query ? "/laptops" : undefined }, ...(search && query ? [{ label: `Tìm kiếm: ${query}` }] : [])]}/>}
      <div className="section-heading product-heading"><div><span className="section-kicker">SẢN PHẨM</span><h2>{title}</h2></div><span className="stock-note">Dữ liệu từ hệ thống</span></div>
      <div className="catalog-layout">
        {filterOpen && <button className="react-filter-backdrop" type="button" aria-label="Đóng bộ lọc" onClick={() => setFilterOpen(false)}/>}
        <FilterPanel fields={data.filterFields} facets={data.facets} filters={filters} onChange={change} onClear={clear} open={filterOpen} onClose={() => setFilterOpen(false)}/>
        <div className="catalog-main">
          <div className="catalog-toolbar"><div><button type="button" className="button button--outline mobile-filter-button" aria-expanded={filterOpen} onClick={() => setFilterOpen(true)}>Bộ lọc</button><span>{priceError ? "Khoảng giá không hợp lệ" : data.loading && !data.items.length ? "Đang tải dữ liệu" : data.error && !data.items.length ? "Không tải được dữ liệu" : data.count === null ? `${data.items.length} sản phẩm` : `${data.count} sản phẩm`}</span></div><SortSelect options={data.sortOptions} value={sort} onChange={value => change({ sort: value })}/></div>
          <div className="active-filters">{Object.entries(filters).map(([name, value]) => <FilterChip key={name} label={chipLabel(name, value)} onRemove={() => change({ [name]: "" })}/>)}</div>
          {priceError ? <ErrorMessage title="Khoảng giá không hợp lệ" message={priceError}/> : <>
            {data.loading && !data.items.length && <LoadingSkeleton cards/>}
            {data.items.length > 0 && <ProductGrid products={data.items} {...cart}/>}
            {data.error && <ErrorMessage message={data.error} onRetry={data.retry}/>}
            {!data.loading && !data.error && !data.items.length && <EmptyState onAction={query && !Object.keys(filters).length ? () => navigate("/laptops") : clear} actionLabel={query && !Object.keys(filters).length ? "Xem tất cả laptop" : "Xóa bộ lọc"}/>}
            {data.items.length > 0 && <Pagination shown={data.items.length} count={data.count} hasMore={data.next} loading={data.loading} error={data.error} onLoadMore={data.loadMore}/>}
          </>}
        </div>
      </div>
    </div></section>
  </>;
}
