import { Link, Route, Routes } from "react-router-dom";
import AdminLayout from "./layouts/AdminLayout.jsx";
import PermissionRoute from "./routes/PermissionRoute.jsx";
import { ROLE, STAFF_ROLES } from "./utils/permissions.js";
import Dashboard from "./pages/admin/Dashboard.jsx";
import ProductModelManagement from "./pages/admin/ProductModelManagement.jsx";
import ProductManagement from "./pages/admin/ProductManagement.jsx";
import EmployeeManagement from "./pages/admin/EmployeeManagement.jsx";
import UserManagement from "./pages/admin/UserManagement.jsx";
import RoleManagement from "./pages/admin/RoleManagement.jsx";
import "../admin.css";

// Nested Routes are scoped to /admin/* in AppRoutes. Both direct access and
// Sidebar navigation go through the same guards.
export default function AdminApp() {
  return <Routes><Route element={<PermissionRoute roles={STAFF_ROLES}><AdminLayout/></PermissionRoute>}>
    <Route index element={<Dashboard/>}/>
    <Route path="models" element={<ProductModelManagement/>}/>
    <Route path="products" element={<ProductManagement/>}/>
    <Route path="employees" element={<PermissionRoute roles={[ROLE.ADMIN]}><EmployeeManagement/></PermissionRoute>}/>
    <Route path="users" element={<PermissionRoute roles={[ROLE.ADMIN]}><UserManagement/></PermissionRoute>}/>
    <Route path="roles" element={<PermissionRoute roles={[ROLE.ADMIN]}><RoleManagement/></PermissionRoute>}/>
    <Route path="*" element={<section className="admin-feedback"><h2>404 – Không tìm thấy trang quản trị</h2><Link to="/admin">Về Dashboard</Link></section>}/>
  </Route></Routes>;
}
