
# LaptopStore

## Công nghệ

- Frontend: React + Vite (`laptop-store/frontend`)
- Backend: Django REST Framework + SQLite (`laptop-store/laptop-backend`)
- Trang cửa hàng: `http://localhost:5173/`
- Trang quản trị: `http://localhost:5173/admin.html`

## Chạy backend

```powershell
cd laptop-store\laptop-backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

## Chạy frontend

```powershell
cd laptop-store\frontend
npm install
npm run dev
```

Mặc định frontend gọi API tại `http://127.0.0.1:8000`. Để đổi địa chỉ API, tạo file `.env.local` trong `frontend` và đặt `VITE_API_BASE_URL=http://localhost:8000`.
