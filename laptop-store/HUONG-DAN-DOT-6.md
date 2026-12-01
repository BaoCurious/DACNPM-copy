# Đợt 6 – Hoàn thiện FE-01 đến FE-10

## Nền tảng và phạm vi

- Frontend: Dot-5-Frontend-Full.zip. Backend: mã nguồn bản A DACNPM-copy.zip; kiểm tra hồi quy cùng hai file khởi tạo Admin từ Đợt 5.1. Không ghi đè hai file đó trong patch.
- Đối chiếu mục 2.1–2.4, mục 3, 3.1, 3.2 và 4 của tài liệu TÀI LIỆU PHÂN TÍCH.docx. Bản B (laptop-frontend.zip): tham khảo ProductDetail.jsx (bảng thông số) và App.jsx (tìm kiếm, lọc, sắp xếp). Không lấy giá/ảnh/thông số tĩnh của B làm dữ liệu sản phẩm thật.
- Patch chứa 28 file mã nguồn mới/sửa, không xóa file. Không có database, node_modules, dist, .git, .env.local, lockfile hay mật khẩu. Bản Full chỉ chứa frontend; muốn dùng API mới cần patch backend. Không thêm dependency.
- Giữ nguyên JWT, quyền Admin/Employee, route, giỏ/đơn hàng và cơ chế chống trùng của đợt trước (chỉ làm rõ lỗi 404 giỏ hàng và thêm liên kết giỏ ở thông báo; public API không đọc phiên). Giữ Grid Admin đợt 5; admin.css chỉ thêm quy tắc hiển thị fieldset thông số.

## 1. Sao lưu trước khi cập nhật

Dừng Vite và Django (Ctrl+C ở từng Terminal). Tại thư mục project, kiểm tra Git và commit hoặc sao lưu các thay đổi riêng. Nếu dùng SQLite, sao lưu db.sqlite3 khi server đã dừng; nếu dùng MySQL, tạo bản sao lưu bằng công cụ quản trị MySQL. Không thay DB bằng file ZIP, không xóa migration cũ và không dùng --fake để né lỗi migration.

```powershell
cd C:\Users\tranb\Desktop\DACNPM-copy\laptop-store
Test-Path .\frontend\frontend
Test-Path .\laptop-backend\laptop-backend
```

Cả hai phải False. Kiểm tra cấu hình DB thực tế với cùng môi trường Python và biến MYSQL_PASSWORD (nếu có):

```powershell
cd laptop-backend
python manage.py shell -c "from django.conf import settings; print(settings.DATABASES['default']['ENGINE']); print(settings.DATABASES['default']['NAME'])"
```

Chỉ khi dùng SQLite và database thực là db.sqlite3:

```powershell
Copy-Item .\db.sqlite3 "$env:USERPROFILE\Desktop\laptopstore-backup-$(Get-Date -Format yyyyMMdd-HHmmss).sqlite3"
```

## 2. Giải nén chung frontend và backend

Tại `DACNPM-copy/laptop-store`, không phải `frontend` hay `laptop-backend`:

```powershell
cd C:\Users\tranb\Desktop\DACNPM-copy\laptop-store
Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\Dot-6-Patch.zip" -DestinationPath . -Force
Test-Path .\frontend\tests\catalog-advanced.test.js
Test-Path .\laptop-backend\accounts\migrations\0004_product_catalog_details.py
```

Hai kết quả True. Nếu bạn đã thay đổi các file kể từ bản A/đợt 5 (ví dụ đã thêm API giỏ hàng), hãy so sánh và merge trước khi ghi đè, đặc biệt accounts/models.py, serializers.py và views.py. Patch không thay config/urls.py, settings.py, product_urls.py, API giỏ hàng/đặt hàng.

## 3. Migration bắt buộc (backend)

Trong cùng môi trường ảo và cấu hình DB đang sử dụng:

```powershell
cd laptop-backend
python manage.py showmigrations accounts
python manage.py migrate --plan
python manage.py migrate
python manage.py check
python manage.py test accounts.test_public_catalog
```

Migration mới: 0004_product_catalog_details, phụ thuộc migration 0003 của bản A. Nếu local đã có nhánh migration khác, cần merge migration đúng cách trước; đừng xóa hoặc fake. 9 test catalog backend dự kiến OK. Nếu đã cài bản 5.1, có thể chạy thêm `python manage.py test accounts.test_public_catalog accounts.test_bootstrap_admin` (14 test). Không chạy bootstrap_admin lại nếu tài khoản đã có.

Khởi động Django:

```powershell
python manage.py runserver
```

## 4. Frontend (Terminal riêng)

```powershell
cd C:\Users\tranb\Desktop\DACNPM-copy\laptop-store\frontend
npm test
npm run lint
npm run build
npm run dev
```

Dự kiến 72 bài test (63 cũ + 9 mới). Không cần npm install nếu dependency đợt 5 vẫn có. Lint/build chưa xác minh trong môi trường tạo patch vì thiếu eslint-plugin-react, React Router DOM và native binding Linux; cần chạy trên máy bạn.

## 5. Nhập dữ liệu kỹ thuật thật

Database ban đầu có 18 Product, 18 ProductModel, 7 Brand và 2 Category; 18 SKU đều chưa có thông số cấu trúc ở các trường mới. Migration giữ nguyên mọi giá trị cũ, không tự suy đoán thông số từ tên. Đăng nhập Admin hoặc Employee tại http://localhost:5173/login, mở http://localhost:5173/admin/products, chọn Sửa. Điền CPU, RAM (GB), dung lượng lưu trữ (GB), GPU, màn hình, hệ điều hành và ảnh riêng (mỗi dòng một URL HTTP(S), tối đa 12). Để trống nếu chưa xác minh. Lưu rồi mở lại /laptops.

Muốn kiểm thử chọn phiên bản: tạo thêm một SKU thật khác thuộc cùng ProductModel, nhập giá/tồn kho/thông số thật; hoặc dùng môi trường test và dữ liệu kiểm thử rõ ràng. Không dùng lại SKU đã tồn tại. Biến thể inactive không xuất hiện ở public. Khi mẫu/thương hiệu/danh mục inactive, SKU liên quan cũng bị ẩn ở public (chủ đích để trạng thái ngừng bán nhất quán). Không thay đổi tồn kho hay giá tự động.

## 6. Hợp đồng API và kiểm thử thủ công

- GET /api/products/?q=ASUS+TUF: mỗi từ phải khớp ít nhất một trường (tên, SKU, mẫu, hãng, danh mục, CPU, GPU, màn hình, OS); không có tìm kiếm AI, fuzzy hay bỏ dấu riêng.
- GET /api/products/?brand=ASUS&brand=Lenovo&ram_gb=16&sort=price_asc: OR trong cùng trường, AND giữa các trường; trường lọc: brand, category, cpu, ram_gb, storage_gb, gpu, screen, min_price, max_price. Số đếm facet là số SKU trong toàn bộ danh mục đang hiển thị, không phải số lượng sau lọc. RAM/dung lượng chỉ hiển thị nếu đã có dữ liệu. Màn hình lọc theo chuỗi đã nhập, chưa chuẩn hóa kích thước số.
- sort: relevance (SKU/tên khớp chính xác ưu tiên), price_asc, price_desc, name_asc, name_desc, newest (updated_at). Phân trang 6 SKU/trang, tie-break theo pk.
- GET /api/products/<sku>/: trả đúng SKU và các SKU đang hoạt động cùng mẫu, có giá/tồn kho/specs/images riêng; ảnh mẫu làm ảnh bổ sung dự phòng. Không mượn giá/thông số/ảnh riêng của SKU khác. React đổi URL khi chọn phiên bản và tải lại chi tiết.
- Admin POST/PATCH /api/accounts/admin/products/ (hoặc /<numeric id>/): thêm trường tùy chọn; giá và kho không đổi hợp đồng cũ. Các quyền backend vẫn giữ nguyên.
- FE-07: chọn số lượng từ 1 đến tồn kho đang hiển thị, CartContext gửi đúng SKU/số lượng và chỉ báo thành công khi server xác nhận. Backend bản A vẫn thiếu /api/cart và /api/orders; lỗi 404 sẽ không biến mất chỉ nhờ đợt 6. Cần đợt 7/4.1 để giao dịch thật hoạt động. Đánh giá, sản phẩm liên quan, khuyến mãi chỉ bổ sung khi có nguồn API.
- Kiểm tra tìm bằng Enter hoặc nút tìm; từ khóa rỗng chuyển về danh sách; back từ chi tiết giữ query/filter/sort. Kiểm tra thêm/bỏ hai hãng, giá sai, kết quả rỗng, tải thêm, ảnh lỗi, SKU ngừng bán, số lượng vượt tồn kho, drawer bộ lọc trên mobile (ESC, đóng, focus), 403 Admin, bố cục Admin, đăng nhập/logout.

## 7. Kết quả xác minh tại môi trường tạo patch

- Node.js 22.16.0: 72/72, Axios lấy từ bản B; test API frontend phần lớn dùng adapter giả lập.
- Django 5.2.19/SQLite: 14/14 (9 test catalog mới + 5 test bootstrap Admin).
- Migration trên bản sao db.sqlite3 nguyên gốc thành công; so sánh tất cả cột cũ của bảng Product, ProductModel, Brand, Category, auth_user, auth_user_groups: dữ liệu không đổi. 18/18 sản phẩm, 1/1 tài khoản gốc. `makemigrations --check --dry-run`: no changes detected.
- HTTP thực tế: Node productService gọi Django server tạm: count=18, trang đầu 6 SKU, chi tiết đúng SKU và hai hãng ASUS/Acer trả 6 SKU. Đây không phải E2E React.
- Chromium: CSS thật + DOM tái hiện ở 1440,1024,768,390,320px; grid catalog, drawer ở mobile và vùng chi tiết không tràn sau khi sửa gallery. Không phải kiểm thử toàn bộ React website.
- Chưa chạy thành công ESLint/Vite build vì môi trường thiếu dependency tương ứng; chưa xác nhận MySQL migration, Cloudinary upload, giỏ/đơn thật hoặc trình duyệt với React bundle. Bắt buộc nghiệm thu trên máy bạn.

## 8. Danh sách file

| STT | Loại | Đường dẫn (từ laptop-store) |
|---:|---|---|
| 1 | Sửa | `frontend/admin.css` |
| 2 | Sửa | `frontend/package.json` |
| 3 | Sửa | `frontend/src/components/admin/ProductForm.jsx` |
| 4 | Sửa | `frontend/src/components/cart/CartNotice.jsx` |
| 5 | Sửa | `frontend/src/components/common/ProductImage.jsx` |
| 6 | Sửa | `frontend/src/components/customer/Header.jsx` |
| 7 | Sửa | `frontend/src/components/customer/SearchBar.jsx` |
| 8 | Sửa | `frontend/src/components/product/FilterPanel.jsx` |
| 9 | Sửa | `frontend/src/components/product/ProductCard.jsx` |
| 10 | Sửa | `frontend/src/components/product/ProductInfo.jsx` |
| 11 | Sửa | `frontend/src/components/product/VariantSelector.jsx` |
| 12 | Sửa | `frontend/src/context/CartContext.jsx` |
| 13 | Sửa | `frontend/src/hooks/useProductDetail.js` |
| 14 | Sửa | `frontend/src/pages/customer/CatalogPage.jsx` |
| 15 | Sửa | `frontend/src/pages/customer/ProductDetail.jsx` |
| 16 | Sửa | `frontend/src/services/api.js` |
| 17 | Sửa | `frontend/src/services/productService.js` |
| 18 | Sửa | `frontend/src/styles/storefront.css` |
| 19 | Sửa | `frontend/src/utils/admin.js` |
| 20 | Sửa | `frontend/src/utils/catalog.js` |
| 21 | Sửa | `frontend/src/utils/normalizeProduct.js` |
| 22 | Thêm | `frontend/tests/catalog-advanced.test.js` |
| 23 | Thêm | `laptop-backend/accounts/catalog_views.py` |
| 24 | Thêm | `laptop-backend/accounts/migrations/0004_product_catalog_details.py` |
| 25 | Sửa | `laptop-backend/accounts/models.py` |
| 26 | Sửa | `laptop-backend/accounts/serializers.py` |
| 27 | Thêm | `laptop-backend/accounts/test_public_catalog.py` |
| 28 | Sửa | `laptop-backend/accounts/views.py` |

## 9. Git

```powershell
cd (git rev-parse --show-toplevel)
git status --short
git add laptop-store/frontend laptop-store/laptop-backend/accounts
# Kiểm tra kỹ các file đang stage, tuyệt đối không commit DB/mật khẩu/node_modules
 git diff --cached --name-only
 git diff --cached --stat
 git commit -m "feat: complete storefront catalog requirements FE-01 to FE-10"
 git push -u origin HEAD
```

Nếu repo chứa thay đổi khác của teammate, chỉ stage các đường dẫn trong manifest thay vì cả thư mục.

## 10. Bước tiếp theo

Đợt 7 – Hoàn thiện UC02: ưu tiên backend giỏ hàng, gộp giỏ, checkout COD và quyền sở hữu đơn; sau đó review/coupon theo tài liệu. Đợt 6 không thực hiện API này.
