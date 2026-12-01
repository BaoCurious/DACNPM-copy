(function () {
  const base = window.LAPTOPIA_API_BASE || "http://127.0.0.1:8000";
  const token = sessionStorage.getItem("laptopstore-access");
  const refresh = sessionStorage.getItem("laptopstore-refresh");

  function toast(message, type = "") {
    const node = document.createElement("div");
    node.className = `toast${type ? ` toast--${type}` : ""}`;
    node.textContent = message;
    document.querySelector("#toast-region").append(node);
    setTimeout(() => node.remove(), 3500);
  }

  async function request(path, options = {}) {
    const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) };
    const response = await fetch(`${base}${path}`, { ...options, headers });
    let payload = null;
    try { payload = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(payload?.error || payload?.detail || `Máy chủ trả về lỗi ${response.status}.`);
    return payload;
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  }

  function formatPrice(value) {
    return new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + "₫";
  }

  function openModal(title, body) {
    document.querySelector("#admin-modal-content").innerHTML = `<h2>${escapeHtml(title)}</h2>${body}`;
    document.querySelector("#admin-modal").hidden = false;
  }
  function closeModal() { document.querySelector("#admin-modal").hidden = true; }
  function statusPill(active) { return `<span class="status-pill ${active ? "" : "off"}">${active ? "Đang hoạt động" : "Ngừng hoạt động"}</span>`; }

  async function loadProfile() {
    if (!token) throw new Error("Vui lòng đăng nhập tài khoản quản trị.");
    const profile = await request("/api/accounts/profile/");
    if (profile.role !== "Admin" && profile.role !== "Employee") throw new Error("Tài khoản không có quyền truy cập khu vực quản trị.");
    document.querySelector("#admin-user-name").textContent = profile.first_name || profile.username;
  }

  async function loadDashboard() {
    const data = await request("/api/accounts/admin/dashboard/");
    document.querySelector("#admin-stats").innerHTML = `
      <article class="admin-stat"><span>Sản phẩm</span><strong>${data.products}</strong></article>
      <article class="admin-stat"><span>Mẫu laptop</span><strong>${data.models}</strong></article>
      <article class="admin-stat"><span>Tài khoản</span><strong>${data.users}</strong></article>
      <article class="admin-stat"><span>Tồn kho</span><strong>${data.stock}</strong></article>`;
  }

  let brands = [], categories = [], models = [], products = [];

  async function loadModels() {
    [brands, categories, models] = await Promise.all([
      request("/api/accounts/admin/brands/"),
      request("/api/accounts/admin/categories/"),
      request("/api/accounts/admin/product-models/")
    ]);
    document.querySelector("#models-count").textContent = `${models.length} mẫu`;
    document.querySelector("#models-body").innerHTML = models.length ? models.map(item => `
      <tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.brand_name)}</td><td>${escapeHtml(item.category_name)}</td><td>${statusPill(item.is_active)}</td>
      <td><div class="table-actions"><button data-edit-model="${item.id}">Sửa</button><button data-delete-model="${item.id}">Ngừng</button></div></td></tr>`).join("") :
      `<tr><td colspan="5">Chưa có mẫu sản phẩm.</td></tr>`;
  }

  function modelForm(item = {}) {
    openModal(item.id ? "Cập nhật mẫu laptop" : "Thêm mẫu laptop", `
      <form class="admin-form" id="model-form">
        <input type="hidden" name="id" value="${item.id || ""}">
        <label>Tên mẫu<input name="name" required value="${escapeHtml(item.name || "")}" placeholder="Ví dụ: Aspire 5"></label>
        <label>Thương hiệu<select name="brand" required>${brands.map(b => `<option value="${b.id}" ${String(item.brand) === String(b.id) ? "selected" : ""}>${escapeHtml(b.name)}</option>`).join("")}</select></label>
        <label>Danh mục<select name="category" required>${categories.map(c => `<option value="${c.id}" ${String(item.category) === String(c.id) ? "selected" : ""}>${escapeHtml(c.name)}</option>`).join("")}</select></label>
        <label>Mô tả<textarea name="description">${escapeHtml(item.description || "")}</textarea></label>
        <label>URL hình ảnh<input name="image_url" type="url" value="${escapeHtml(item.image_url || "")}" placeholder="https://..."></label>
        <label>Trạng thái<select name="is_active"><option value="true" ${item.is_active !== false ? "selected" : ""}>Đang kinh doanh</option><option value="false" ${item.is_active === false ? "selected" : ""}>Ngừng kinh doanh</option></select></label>
        <div class="admin-form__actions"><button type="button" class="button button--outline" data-close-admin-modal>Hủy</button><button type="submit" class="button button--primary">Lưu mẫu</button></div>
      </form>`);
  }

  async function saveModel(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const id = data.id;
    delete data.id;
    data.brand = Number(data.brand); data.category = Number(data.category);
    data.is_active = data.is_active === "true";
    await request(id ? `/api/accounts/admin/product-models/${id}/` : "/api/accounts/admin/product-models/", {
      method: id ? "PATCH" : "POST", body: JSON.stringify(data)
    });
    closeModal(); toast("Đã lưu mẫu sản phẩm.", "success"); await loadModels();
  }

  async function loadProducts() {
    products = await request("/api/accounts/admin/products/");
    if (!models.length) models = await request("/api/accounts/admin/product-models/");
    document.querySelector("#products-count").textContent = `${products.length} biến thể`;
    document.querySelector("#products-body").innerHTML = products.length ? products.map(item => `
      <tr><td>${escapeHtml(item.sku)}</td><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.model_name)}</td><td>${formatPrice(item.price)}</td><td>${item.stock}</td><td>${statusPill(item.is_active)}</td>
      <td><div class="table-actions"><button data-edit-product="${item.id}">Sửa</button><button data-delete-product="${item.id}">Ngừng</button></div></td></tr>`).join("") :
      `<tr><td colspan="7">Chưa có biến thể sản phẩm.</td></tr>`;
  }

  function productForm(item = {}) {
    openModal(item.id ? "Cập nhật biến thể" : "Thêm biến thể", `
      <form class="admin-form" id="product-form">
        <input type="hidden" name="id" value="${item.id || ""}">
        <label>Mẫu laptop<select name="model" required>${models.map(m => `<option value="${m.id}" ${String(item.model) === String(m.id) ? "selected" : ""}>${escapeHtml(m.brand_name)} ${escapeHtml(m.name)}</option>`).join("")}</select></label>
        <label>SKU<input name="sku" required value="${escapeHtml(item.sku || "")}"></label>
        <label>Tên biến thể<input name="name" required value="${escapeHtml(item.name || "")}" placeholder="Ví dụ: RAM 16GB - SSD 512GB"></label>
        <label>Giá bán<input name="price" type="number" min="0" required value="${item.price || 0}"></label>
        <label>Tồn kho<input name="stock" type="number" min="0" required value="${item.stock || 0}"></label>
        <label>Trạng thái<select name="is_active"><option value="true" ${item.is_active !== false ? "selected" : ""}>Đang kinh doanh</option><option value="false" ${item.is_active === false ? "selected" : ""}>Ngừng kinh doanh</option></select></label>
        <div class="admin-form__actions"><button type="button" class="button button--outline" data-close-admin-modal>Hủy</button><button type="submit" class="button button--primary">Lưu biến thể</button></div>
      </form>`);
  }

  async function saveProductForm(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const id = data.id; delete data.id;
    data.model = Number(data.model); data.price = Number(data.price); data.stock = Number(data.stock);
    data.is_active = data.is_active === "true";
    await request(id ? `/api/accounts/admin/products/${id}/` : "/api/accounts/admin/products/", {
      method: id ? "PATCH" : "POST", body: JSON.stringify(data)
    });
    closeModal(); toast("Đã lưu biến thể.", "success"); await loadProducts();
  }

  async function loadUsers() {
    const users = await request("/api/accounts/admin/users/");
    const employees = users.filter(u => u.roles.includes("Employee") || u.is_superuser);
    document.querySelector("#users-count").textContent = `${users.length} tài khoản`;
    document.querySelector("#employees-count").textContent = `${employees.length} nhân viên`;
    const renderRows = list => list.map(u => `
      <tr><td><strong>${escapeHtml(u.username)}</strong></td><td>${escapeHtml(`${u.first_name} ${u.last_name}`.trim() || "—")}</td><td>${escapeHtml(u.email || "—")}</td>
      <td>${escapeHtml(u.is_superuser ? "Admin" : u.roles.join(", ") || "Chưa phân vai trò")}</td><td>${statusPill(u.is_active)}</td>
      <td><div class="table-actions">${u.is_superuser ? "" : `<button data-toggle-user="${u.id}" data-active="${u.is_active}">${u.is_active ? "Vô hiệu" : "Kích hoạt"}</button>`}</div></td></tr>`).join("");
    document.querySelector("#users-body").innerHTML = renderRows(users) || `<tr><td colspan="6">Chưa có tài khoản.</td></tr>`;
    document.querySelector("#employees-body").innerHTML = renderRows(employees) || `<tr><td colspan="6">Chưa có nhân viên.</td></tr>`;
  }

  function employeeForm() {
    openModal("Tạo tài khoản nhân viên", `
      <form class="admin-form" id="employee-form">
        <label>Tên đăng nhập<input name="username" required minlength="3" placeholder="nhanvien01"></label>
        <label>Email<input name="email" type="email" placeholder="nhanvien@laptopstore.vn"></label>
        <label>Họ<input name="last_name"></label>
        <label>Tên<input name="first_name"></label>
        <label>Mật khẩu<input name="password" type="password" minlength="8" required></label>
        <input type="hidden" name="role" value="Employee">
        <div class="admin-form__actions"><button type="button" class="button button--outline" data-close-admin-modal>Hủy</button><button type="submit" class="button button--primary">Tạo nhân viên</button></div>
      </form>`);
  }

  async function saveEmployee(event) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    await request("/api/accounts/admin/users/", { method: "POST", body: JSON.stringify(data) });
    closeModal(); toast("Đã tạo tài khoản nhân viên.", "success"); await loadUsers();
  }

  async function toggleUser(button) {
    const active = button.dataset.active !== "true";
    await request(`/api/accounts/admin/users/${button.dataset.toggleUser}/`, {
      method: "PATCH", body: JSON.stringify({ is_active: active })
    });
    toast(active ? "Đã kích hoạt tài khoản." : "Đã vô hiệu hóa tài khoản.", "success");
    await loadUsers();
  }

  async function loadRoles() {
    const roles = await request("/api/accounts/admin/roles/");
    document.querySelector("#roles-grid").innerHTML = roles.map(role => `
      <article class="admin-role-card"><strong>${escapeHtml(role.name)}</strong><p>${role.name === "Admin" ? "Quản trị toàn hệ thống" : role.name === "Employee" ? "Nghiệp vụ bán hàng và quản lý sản phẩm" : "Mua sắm và quản lý tài khoản cá nhân"}</p></article>`).join("");
  }

  function switchPage(name) {
    document.querySelectorAll(".admin-nav__item").forEach(el => el.classList.toggle("is-active", el.dataset.adminPage === name));
    document.querySelectorAll(".admin-page").forEach(el => el.classList.remove("is-active"));
    document.querySelector(`#page-${name}`).classList.add("is-active");
    const titles = { dashboard:"Dashboard", models:"Mẫu sản phẩm", products:"Biến thể sản phẩm", employees:"Nhân viên", users:"Tài khoản", roles:"Vai trò" };
    document.querySelector("#admin-page-title").textContent = titles[name];
  }

  document.querySelectorAll("[data-admin-page]").forEach(button => button.addEventListener("click", () => switchPage(button.dataset.adminPage)));
  document.querySelectorAll("[data-close-admin-modal]").forEach(button => button.addEventListener("click", closeModal));
  document.querySelector("#admin-logout").addEventListener("click", async () => {
    if (refresh) { try { await request("/api/accounts/logout/", { method:"POST", body:JSON.stringify({ refresh }) }); } catch (_) {} }
    sessionStorage.removeItem("laptopstore-access"); sessionStorage.removeItem("laptopstore-refresh");
    location.href = "./index.html";
  });
  document.querySelector("#add-model").addEventListener("click", () => modelForm());
  document.querySelector("#add-product").addEventListener("click", () => productForm());
  document.querySelector("#add-employee").addEventListener("click", employeeForm);
  document.addEventListener("submit", (event) => {
    if (event.target.id === "model-form") saveModel(event).catch(e => toast(e.message, "error"));
    if (event.target.id === "product-form") saveProductForm(event).catch(e => toast(e.message, "error"));
    if (event.target.id === "employee-form") saveEmployee(event).catch(e => toast(e.message, "error"));
  });
  document.addEventListener("click", async (event) => {
    const editModel = event.target.closest("[data-edit-model]");
    if (editModel) { modelForm(models.find(m => m.id === Number(editModel.dataset.editModel))); return; }
    const deleteModel = event.target.closest("[data-delete-model]");
    if (deleteModel) {
      if (!confirm("Ngừng kinh doanh mẫu này?")) return;
      try { await request(`/api/accounts/admin/product-models/${deleteModel.dataset.deleteModel}/`, { method:"PATCH", body:"{\"is_active\":false}" }); toast("Đã ngừng mẫu.", "success"); await loadModels(); } catch(e){toast(e.message,"error");}
      return;
    }
    const editProduct = event.target.closest("[data-edit-product]");
    if (editProduct) { productForm(products.find(p => p.id === Number(editProduct.dataset.editProduct))); return; }
    const deleteProduct = event.target.closest("[data-delete-product]");
    if (deleteProduct) {
      if (!confirm("Ngừng kinh doanh biến thể này?")) return;
      try { await request(`/api/accounts/admin/products/${deleteProduct.dataset.deleteProduct}/`, { method:"PATCH", body:"{\"is_active\":false}" }); toast("Đã ngừng biến thể.", "success"); await loadProducts(); } catch(e){toast(e.message,"error");}
      return;
    }
    const toggle = event.target.closest("[data-toggle-user]");
    if (toggle) toggleUser(toggle).catch(e => toast(e.message,"error"));
  });

  async function start() {
    try {
      const profile = await request("/api/accounts/profile/");
      if (profile.role !== "Admin" && profile.role !== "Employee") throw new Error("Tài khoản không có quyền truy cập khu vực quản trị.");
      document.querySelector("#admin-user-name").textContent = profile.first_name || profile.username;
      await Promise.all([loadDashboard(), loadModels(), loadProducts()]);
      if (profile.role === "Admin") {
        await Promise.all([loadUsers(), loadRoles()]);
      } else {
        for (const name of ["employees", "users", "roles"]) {
          document.querySelector(`[data-admin-page="${name}"]`)?.remove();
        }
      }
    } catch (error) {
      toast(error.message, "error");
      setTimeout(() => { location.href = "./index.html"; }, 1800);
    }
  }
  start();
})();
