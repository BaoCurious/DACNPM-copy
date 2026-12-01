import { useState } from "react";
import useAdminResource, { useAdminMutation } from "../../hooks/useAdminResource.js";
import { getUsers, createEmployee, setUserActive } from "../../services/adminService.js";
import { isEmployeeRow, canToggleUser } from "../../utils/admin.js";
import useAuth from "../../hooks/useAuth.js";
import DataTable from "./DataTable.jsx";
import StatusBadge from "./StatusBadge.jsx";
import AdminToolbar from "./AdminToolbar.jsx";
import AdminResource from "./AdminResource.jsx";
import EmployeeForm from "./EmployeeForm.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function UserManagementTable({ employeesOnly = false }) {
  const auth = useAuth();
  const resource = useAdminResource(getUsers);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState("");
  const mutation = useAdminMutation(() => { setNotice(dialog?.kind === "add" ? "Đã tạo tài khoản nhân viên." : "Đã cập nhật trạng thái tài khoản."); setDialog(null); resource.refresh(); });
  const open = (kind, item = null) => { mutation.reset(); setNotice(""); setDialog({ kind, item }); };
  const close = () => { if (!mutation.busy) { setDialog(null); if (mutation.uncertain) resource.refresh(); } };
  const rows = resource.data ? (employeesOnly ? resource.data.filter(isEmployeeRow) : resource.data) : [];
  const title = employeesOnly ? "Nhân viên" : "Tài khoản";
  const columns = [
    { key: "username", label: "Tài khoản", render: row => <strong>{row.username}</strong> },
    { key: "full_name", label: "Họ tên", render: row => `${row.first_name || ""} ${row.last_name || ""}`.trim() || "—" },
    { key: "email", label: "Email" },
    { key: "roles", label: "Vai trò", render: row => row.is_superuser ? "Admin" : (row.roles || []).join(", ") || "Chưa phân vai trò" },
    { key: "active", label: "Trạng thái", render: row => <StatusBadge active={row.is_active}/> },
    { key: "actions", label: "Thao tác", render: row => canToggleUser(row) && String(row.id) !== String(auth.user?.id) ? <div className="table-actions"><button type="button" disabled={mutation.busy} onClick={() => open("toggle", row)}>{row.is_active ? "Vô hiệu" : "Kích hoạt"}</button></div> : "—" }
  ];
  return <section><AdminToolbar title={title} count={resource.data ? `${rows.length} ${employeesOnly ? "nhân viên" : "tài khoản"}` : null} onRefresh={() => { setNotice(""); resource.refresh(); }} onAdd={employeesOnly ? () => open("add") : undefined} addLabel="+ Tạo nhân viên" disabled={resource.loading || mutation.busy || Boolean(dialog)} addDisabled={!resource.data}/>{notice && <p role="status" className="admin-success">{notice}</p>}<AdminResource resource={resource}><DataTable rows={rows} columns={columns} label={title}/></AdminResource>
    {dialog?.kind === "add" && <EmployeeForm busy={mutation.busy} error={mutation.error} blocked={mutation.uncertain} onClose={close} onSave={fields => mutation.run(options => createEmployee(fields, options))}/>}
    {dialog?.kind === "toggle" && <ConfirmDialog title={dialog.item.is_active ? "Vô hiệu hóa tài khoản" : "Kích hoạt tài khoản"} message={`${dialog.item.is_active ? "Vô hiệu hóa" : "Kích hoạt"} tài khoản ${dialog.item.username}?`} busy={mutation.busy} error={mutation.error} blocked={mutation.uncertain} onClose={close} onConfirm={() => mutation.run(options => setUserActive(dialog.item.id, !dialog.item.is_active, options))}/>}
  </section>;
}
