import api from "./api.js";
import { modelPayload, productPayload, employeePayload, adminId } from "../utils/admin.js";
const base = "/api/accounts/admin/";
const path = (resource, id) => `${base}${resource}/${id === undefined ? "" : `${adminId(id)}/`}`;
async function list(resource, options) {
  const { data } = await api.get(path(resource), options);
  // These endpoints return arrays in the existing Django backend. Do not silently
  // truncate a future paginated response or interpret an error as an empty list.
  if (!Array.isArray(data)) throw new Error("Danh sách quản trị không đúng cấu trúc API hiện tại.");
  return data;
}
async function save(resource, payload, id, options) {
  return (await (id === undefined ? api.post(path(resource), payload, options) : api.patch(path(resource, id), payload, options))).data;
}
export async function getDashboard(options) {
  const { data } = await api.get(path("dashboard"), options);
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Dashboard trả dữ liệu không hợp lệ.");
  return data;
}
export const getBrands = options => list("brands", options);
export const getCategories = options => list("categories", options);
export const getModels = options => list("product-models", options);
export const getProducts = options => list("products", options);
export const getUsers = options => list("users", options);
export const getRoles = options => list("roles", options);
export async function getModelManagement(options) {
  const [brands, categories, rows] = await Promise.all([getBrands(options), getCategories(options), getModels(options)]);
  return { brands, categories, rows };
}
export async function getProductManagement(options) {
  const [models, rows] = await Promise.all([getModels(options), getProducts(options)]);
  return { models, rows };
}
export const saveModel = (fields, id, options) => save("product-models", modelPayload(fields), id, options);
export const saveProduct = (fields, id, options) => save("products", productPayload(fields), id, options);
export const stopModel = (id, options) => save("product-models", { is_active: false }, adminId(id), options);
export const stopProduct = (id, options) => save("products", { is_active: false }, adminId(id), options);
export const createEmployee = (fields, options) => save("users", employeePayload(fields), undefined, options);
export const setUserActive = (id, active, options) => {
  if (typeof active !== "boolean") throw new Error("Trạng thái tài khoản không hợp lệ.");
  return save("users", { is_active: active }, adminId(id), options);
};
