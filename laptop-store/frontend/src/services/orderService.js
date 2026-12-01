import api from "./api.js";
import { sku } from "../utils/cart.js";
import { checkoutPayload, normalizeOrders, normalizeOrder, orderId } from "../utils/orders.js";
const base = "/api/orders";
export async function createOrder(fields, options = {}) {
  const { expectedItems, ...requestOptions } = options;
  const payload = checkoutPayload(fields);
  if (expectedItems !== undefined) payload.expected_items = expectedItems;
  const response = await api.post(base, payload, requestOptions);
  return orderId(response.data);
}
export async function getOrders({ page = 1, ...options } = {}) {
  return normalizeOrders((await api.get(base, { ...options, params: { page } })).data);
}
export async function getOrderDetail(id, options = {}) {
  const response = await api.get(`${base}/${encodeURIComponent(sku(id))}`, options);
  const payload = response.data?.data ?? response.data;
  const order = normalizeOrder(payload?.order ?? payload, true);
  if (order.id !== sku(id)) throw new Error("Mã đơn trả về không khớp yêu cầu.");
  return order;
}
