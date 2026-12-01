import useAdminResource from "../../hooks/useAdminResource.js";
import { getDashboard } from "../../services/adminService.js";
import AdminResource from "../../components/admin/AdminResource.jsx";
import AdminToolbar from "../../components/admin/AdminToolbar.jsx";
import StatCard from "../../components/admin/StatCard.jsx";
const stats = [["products", "Sản phẩm"], ["models", "Mẫu laptop"], ["users", "Tài khoản"], ["stock", "Tồn kho"]];
export default function Dashboard() {
  const resource = useAdminResource(getDashboard);
  return <section><AdminToolbar title="Tổng quan" onRefresh={resource.refresh} disabled={resource.loading}/><AdminResource resource={resource}><div className="admin-stats">{stats.map(([key,title]) => <StatCard key={key} title={title} value={resource.data?.[key]}/>)}</div><section className="admin-panel"><h2>Hoạt động hệ thống</h2><p>Số liệu được tải trực tiếp từ máy chủ Django.</p></section></AdminResource></section>;
}
