import { useState } from "react";
import { fieldName, fieldLabel, normalizeOptions, validatePrice } from "../../utils/catalog.js";

function PriceFilter({ filters, fields, onChange }) {
  const [min, setMin] = useState(filters.min_price || "");
  const [max, setMax] = useState(filters.max_price || "");
  const [error, setError] = useState("");
  return <form className="filter-group" onSubmit={event => {
    event.preventDefault(); const message = validatePrice(min, max); setError(message);
    if (!message) onChange({ ...(fields.includes("min_price") ? { min_price: min } : {}), ...(fields.includes("max_price") ? { max_price: max } : {}) });
  }}><h3>Khoảng giá</h3><div className="price-range">
    {fields.includes("min_price") && <><label htmlFor="min-price">Từ</label><input id="min-price" type="number" min="0" step="1" value={min} onChange={e => setMin(e.target.value)} placeholder="Giá thấp nhất"/></>}
    {fields.includes("max_price") && <><label htmlFor="max-price">Đến</label><input id="max-price" type="number" min="0" step="1" value={max} onChange={e => setMax(e.target.value)} placeholder="Giá cao nhất"/></>}
    <button type="submit" className="button button--outline">Áp dụng</button>
  </div>{error && <p className="form-message" role="alert">{error}</p>}</form>;
}
export default function FilterPanel({ fields, facets, filters, onChange, onClear, open, onClose }) {
  const names = fields.map(fieldName);
  return <aside className={`filter-panel react-filter-panel${open ? " is-open" : ""}`} aria-label="Bộ lọc sản phẩm">
    <div className="filter-panel__heading"><strong>Bộ lọc</strong><button type="button" className="clear-filters" onClick={onClear}>Xóa tất cả</button><button type="button" className="filter-close button button--outline" onClick={onClose}>Đóng</button></div>
    {fields.map(field => {
      const name = fieldName(field);
      if (!name || name === "min_price" || name === "max_price") return null;
      const options = normalizeOptions(facets[name] || facets[`${name}s`]);
      if (!options.length) return null;
      return <fieldset className="filter-group" key={name}><legend>{fieldLabel(field)}</legend>{options.map(option => <label className="filter-option" key={option.value}><input type="checkbox" checked={filters[name] === option.value} onChange={e => onChange({ [name]: e.target.checked ? option.value : "" })}/><span className="custom-check" aria-hidden="true"/>{option.label}</label>)}</fieldset>;
    })}
    {(names.includes("min_price") || names.includes("max_price")) && <PriceFilter key={`${filters.min_price || ""}:${filters.max_price || ""}`} filters={filters} fields={names} onChange={onChange}/>}
    {!fields.length && <p className="filter-placeholder">API chưa cung cấp tùy chọn bộ lọc.</p>}
  </aside>;
}
