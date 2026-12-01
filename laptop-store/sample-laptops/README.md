# Dữ liệu laptop mẫu

Thư mục này cung cấp 18 laptop giả lập và một API test độc lập để thử bộ lọc, tìm kiếm, phân trang, sắp xếp và xem chi tiết. API chỉ đọc dữ liệu từ `laptops.json`; không thay đổi backend Django hoặc cơ sở dữ liệu.

## Chạy thử

Mở terminal tại thư mục dự án `DACNPM-copy` và chạy:

```powershell
py -3 .\laptop-store\sample-laptops\server.py
```

Sau đó mở `laptop-store\frontend\index.html`. API mặc định chạy ở `http://127.0.0.1:8000`, đúng với cấu hình hiện tại của frontend. Nếu cổng 8000 đang được dùng, chạy API ở cổng khác và đổi `LAPTOPIA_API_BASE` trong `laptop-store\frontend\config.js` cho khớp, ví dụ:

```powershell
py -3 .\laptop-store\sample-laptops\server.py --port 8765
```

```js
window.LAPTOPIA_API_BASE = window.LAPTOPIA_API_BASE || "http://127.0.0.1:8765";
```

Các trường lọc: thương hiệu, danh mục, bộ xử lý, RAM, ổ cứng, card đồ họa và khoảng giá. Có thể thử các kiểu sắp xếp giá tăng/giảm, đánh giá cao và tên A–Z. Giá tính bằng đồng Việt Nam; một số mẫu được đặt hết hàng để thử trạng thái còn/hết hàng.

API có thể kiểm tra trực tiếp tại `http://127.0.0.1:8000/api/products/`; endpoint chi tiết theo mã nằm tại `/api/products/<id>/`.
