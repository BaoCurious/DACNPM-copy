import { ROLE, STAFF_ROLES } from "./permissions.js";
export const ADMIN_PAGES = Object.freeze([
  { path: "/admin", title: "Dashboard", icon: "◫", roles: STAFF_ROLES },
  { path: "/admin/models", title: "Mẫu sản phẩm", icon: "▦", roles: STAFF_ROLES },
  { path: "/admin/products", title: "Biến thể sản phẩm", icon: "▤", roles: STAFF_ROLES },
  { path: "/admin/employees", title: "Nhân viên", icon: "♙", roles: [ROLE.ADMIN] },
  { path: "/admin/users", title: "Tài khoản", icon: "♟", roles: [ROLE.ADMIN] },
  { path: "/admin/roles", title: "Vai trò", icon: "◎", roles: [ROLE.ADMIN] }
]);
export const visibleAdminPages = role => ADMIN_PAGES.filter(p => p.roles.includes(role));
export function adminId(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw new Error("ID quản trị không hợp lệ.");
  return Number(value);
}
function required(value, label, max) {
  const text = String(value ?? "").trim();
  if (!text || text.length > max) throw new Error(`${label} phải có từ 1 đến ${max} ký tự.`);
  return text;
}
function active(value) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  throw new Error("Trạng thái không hợp lệ.");
}
export function modelPayload(fields) {
  const image_url = String(fields.image_url ?? "").trim();
  if (image_url) {
    let url;
    try { url = new URL(image_url); } catch { throw new Error("URL hình ảnh không hợp lệ."); }
    if (!["http:", "https:"].includes(url.protocol) || image_url.length > 200) throw new Error("URL hình ảnh phải là HTTP(S), tối đa 200 ký tự.");
  }
  return { name: required(fields.name, "Tên mẫu", 200), brand: adminId(fields.brand), category: adminId(fields.category), description: String(fields.description ?? "").trim(), image_url, is_active: active(fields.is_active) };
}
export function productPayload(fields) {
  const price = String(fields.price ?? "").trim();
  const stock = String(fields.stock ?? "").trim();
  if (!/^\d{1,12}$/.test(price)) throw new Error("Giá bán phải là số nguyên không âm, tối đa 12 chữ số.");
  if (!/^\d+$/.test(stock) || !Number.isSafeInteger(Number(stock)) || Number(stock) > 2147483647) throw new Error("Tồn kho phải là số nguyên từ 0 đến 2147483647.");
  return { model: adminId(fields.model), sku: required(fields.sku, "SKU", 100), name: required(fields.name, "Tên biến thể", 200), price: Number(price), stock: Number(stock), is_active: active(fields.is_active) };
}
export function employeePayload(fields) {
  const username = required(fields.username, "Tên đăng nhập", 150);
  if (username.length < 3) throw new Error("Tên đăng nhập phải có ít nhất 3 ký tự.");
  const password = String(fields.password ?? "");
  if (password.length < 8) throw new Error("Mật khẩu phải có ít nhất 8 ký tự.");
  return { username, email: String(fields.email ?? "").trim(), first_name: String(fields.first_name ?? "").trim(), last_name: String(fields.last_name ?? "").trim(), password, role: ROLE.EMPLOYEE };
}
export const isEmployeeRow = row => row.is_superuser === true || (Array.isArray(row.roles) && row.roles.includes(ROLE.EMPLOYEE));
export const canToggleUser = row => row.is_superuser === false;
export function adminPrice(value) {
  if (value === null || value === undefined || value === "" || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("vi-VN").format(Number(value)) + "₫";
}
