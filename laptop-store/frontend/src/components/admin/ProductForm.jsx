import AdminForm from "./AdminForm.jsx";
import ActiveField from "./ActiveField.jsx";
export default function ProductForm({ item, models, ...props }) {
  return <AdminForm {...props} title={item ? "Cập nhật biến thể" : "Thêm biến thể"} submitLabel="Lưu biến thể">
    <label>Mẫu laptop<select name="model" required defaultValue={item?.model ?? ""}><option value="" disabled>Chọn mẫu laptop</option>{models.map(m => <option key={m.id} value={m.id}>{m.brand_name} {m.name}</option>)}</select></label>
    <label>SKU<input name="sku" required maxLength={100} defaultValue={item?.sku ?? ""}/></label>
    <label>Tên biến thể<input name="name" required maxLength={200} defaultValue={item?.name ?? ""}/></label>
    <label>Giá bán (₫)<input name="price" type="number" min="0" max="999999999999" step="1" required defaultValue={item?.price ?? 0}/></label>
    <label>Tồn kho<input name="stock" type="number" min="0" max="2147483647" step="1" required defaultValue={item?.stock ?? 0}/></label>
    <ActiveField item={item}/>
  </AdminForm>;
}
