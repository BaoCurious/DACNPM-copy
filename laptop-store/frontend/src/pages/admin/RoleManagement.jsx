import useAdminResource from "../../hooks/useAdminResource.js";
import { getRoles } from "../../services/adminService.js";
import AdminToolbar from "../../components/admin/AdminToolbar.jsx";
import AdminResource from "../../components/admin/AdminResource.jsx";
const description = { Admin: "Quản trị toàn hệ thống", Employee: "Nghiệp vụ bán hàng và quản lý sản phẩm", Customer: "Mua sắm và quản lý tài khoản cá nhân" };
export default function RoleManagement() {
  const resource = useAdminResource(getRoles);
  return <section><AdminToolbar title="Vai trò" count={resource.data ? `${resource.data.length} vai trò` : null} onRefresh={resource.refresh} disabled={resource.loading}/><AdminResource resource={resource}><div className="admin-role-grid">{resource.data?.map(role => <article className="admin-role-card" key={role.id}><strong>{role.name}</strong><p>{description[role.name] || "Vai trò do máy chủ cung cấp."}</p></article>)}</div>{resource.data?.length === 0 && <p className="admin-feedback">Chưa có vai trò.</p>}<p className="admin-feedback">Danh sách vai trò hiện chỉ hỗ trợ xem. Phân quyền chi tiết sẽ được hoàn thiện ở đợt 8.</p></AdminResource></section>;
}
