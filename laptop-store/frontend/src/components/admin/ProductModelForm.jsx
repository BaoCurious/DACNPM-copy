import AdminForm from "./AdminForm.jsx";
import ActiveField from "./ActiveField.jsx";
export default function ProductModelForm({ item, brands, categories, ...props }) {
  return <AdminForm {...props} title={item ? "Cập nhật mẫu laptop" : "Thêm mẫu laptop"} submitLabel="Lưu mẫu">
    <label>Tên mẫu<input name="name" required maxLength={200} defaultValue={item?.name ?? ""}/></label>
    <label>Thương hiệu<select name="brand" required defaultValue={item?.brand ?? ""}><option value="" disabled>Chọn thương hiệu</option>{brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
    <label>Danh mục<select name="category" required defaultValue={item?.category ?? ""}><option value="" disabled>Chọn danh mục</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Mô tả<textarea name="description" defaultValue={item?.description ?? ""}/></label>
    <label>URL hình ảnh<input name="image_url" type="url" maxLength={200} defaultValue={item?.image_url ?? ""} placeholder="https://…"/></label>
    <ActiveField item={item}/>
  </AdminForm>;
}
