from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.contrib.auth import authenticate
from django.contrib.auth.models import User, Group
from django.db.models import Count, Sum

from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .serializers import (
    RegisterSerializer, ProfileSerializer, BrandSerializer, CategorySerializer,
    ProductModelSerializer, ProductSerializer,
)
from .permissions import IsAdmin, IsEmployee, IsCustomer
from rest_framework import viewsets
from .models import Brand, Category, ProductModel, Product


# 1. Đăng ký tài khoản
class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


# 2. Đăng nhập
class LoginView(APIView):
    def post(self, request):
        username = request.data.get("username")
        password = request.data.get("password")

        if not username or not password:
            return Response(
                {"error": "Vui lòng nhập tên đăng nhập và mật khẩu"},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = authenticate(
            username=username,
            password=password
        )

        if user is None:
            return Response(
                {"error": "Tên đăng nhập hoặc mật khẩu không đúng"},
                status=status.HTTP_401_UNAUTHORIZED
            )

        return Response({
            "message": "Đăng nhập thành công",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email
            }
        }, status=status.HTTP_200_OK)


# 3. Kiểm tra quyền Admin
class AdminOnlyView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response({
            "message": "Bạn có quyền Admin"
        })


# 4. Kiểm tra quyền Employee
class EmployeeOnlyView(APIView):
    permission_classes = [IsEmployee]

    def get(self, request):
        return Response({
            "message": "Bạn có quyền Employee hoặc Admin"
        })


# 5. Kiểm tra quyền Customer
class CustomerOnlyView(APIView):
    permission_classes = [IsCustomer]

    def get(self, request):
        return Response({
            "message": "Bạn có quyền Customer"
        })


# 6. Xem và cập nhật thông tin cá nhân
class ProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get_role(self, user):
        if user.is_superuser:
            return "Admin"
        elif user.groups.filter(name="Employee").exists():
            return "Employee"
        elif user.groups.filter(name="Customer").exists():
            return "Customer"
        return "Unassigned"

    # Xem thông tin cá nhân
    def get(self, request):
        serializer = ProfileSerializer(request.user)

        return Response({
            **serializer.data,
            "role": self.get_role(request.user)
        })

    # Cập nhật thông tin cá nhân
    def patch(self, request):
        serializer = ProfileSerializer(
            request.user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "message": "Cập nhật thông tin thành công",
            "user": {
                **serializer.data,
                "role": self.get_role(request.user)
            }
        })

class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user

        old_password = request.data.get("old_password")
        new_password = request.data.get("new_password")

        if not old_password or not new_password:
            return Response(
                {"error": "Vui lòng nhập đầy đủ mật khẩu"},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not user.check_password(old_password):
            return Response(
                {"error": "Mật khẩu cũ không đúng"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            validate_password(new_password, user=user)
        except ValidationError as error:
            return Response(
                {"error": error.messages},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(new_password)
        user.save()

        return Response({
            "message": "Đổi mật khẩu thành công"
        })

class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")

        if not refresh_token:
            return Response(
                {"error": "Vui lòng cung cấp Refresh Token"},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()

            return Response(
                {"message": "Đăng xuất thành công"},
                status=status.HTTP_200_OK
            )

        except TokenError:
            return Response(
                {"error": "Refresh Token không hợp lệ hoặc đã bị thu hồi"},
                status=status.HTTP_400_BAD_REQUEST
            )


class AdminUserView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        users = User.objects.prefetch_related("groups").annotate(
            group_count=Count("groups")
        ).order_by("-date_joined")
        data = [{
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "is_active": user.is_active,
            "is_superuser": user.is_superuser,
            "date_joined": user.date_joined,
            "roles": [group.name for group in user.groups.all()],
        } for user in users]
        return Response(data)

    def post(self, request):
        required = ("username", "password", "role")
        if any(not request.data.get(field) for field in required):
            return Response({"error": "Vui lòng nhập tài khoản, mật khẩu và vai trò."}, status=400)

        username = str(request.data["username"]).strip()
        role = str(request.data["role"])
        if role not in ("Employee", "Customer", "Admin"):
            return Response({"error": "Vai trò không hợp lệ."}, status=400)
        if User.objects.filter(username=username).exists():
            return Response({"error": "Tên đăng nhập đã tồn tại."}, status=400)

        password = request.data["password"]
        try:
            validate_password(password)
        except ValidationError as error:
            return Response({"error": error.messages}, status=400)

        user = User.objects.create_user(
            username=username,
            email=request.data.get("email", ""),
            password=password,
            first_name=request.data.get("first_name", ""),
            last_name=request.data.get("last_name", ""),
        )
        if role == "Admin":
            user.is_superuser = True
            user.is_staff = True
            user.save(update_fields=["is_superuser", "is_staff"])
        else:
            group, _ = Group.objects.get_or_create(name=role)
            user.groups.add(group)
        return Response({"message": "Tạo tài khoản thành công.", "id": user.id}, status=201)


class AdminUserDetailView(APIView):
    permission_classes = [IsAdmin]

    def patch(self, request, user_id):
        try:
            user = User.objects.prefetch_related("groups").get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "Không tìm thấy tài khoản."}, status=404)

        for field in ("email", "first_name", "last_name"):
            if field in request.data:
                setattr(user, field, request.data[field])
        if "is_active" in request.data:
            user.is_active = bool(request.data["is_active"])
        user.save()

        if "roles" in request.data:
            role_names = [role for role in request.data["roles"] if role in ("Employee", "Customer")]
            user.groups.clear()
            for role_name in role_names:
                group, _ = Group.objects.get_or_create(name=role_name)
                user.groups.add(group)
        return Response({"message": "Cập nhật tài khoản thành công."})

    def delete(self, request, user_id):
        try:
            user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response({"error": "Không tìm thấy tài khoản."}, status=404)
        if user == request.user:
            return Response({"error": "Không thể vô hiệu chính tài khoản quản trị đang đăng nhập."}, status=400)
        user.is_active = False
        user.save(update_fields=["is_active"])
        return Response({"message": "Đã vô hiệu hóa tài khoản."})


class AdminRoleView(APIView):
    permission_classes = [IsAdmin]

    def get(self, request):
        return Response([{"id": group.id, "name": group.name} for group in Group.objects.all().order_by("name")])


class AdminDashboardView(APIView):
    permission_classes = [IsEmployee]

    def get(self, request):
        return Response({
            "products": Product.objects.count(),
            "active_products": Product.objects.filter(is_active=True).count(),
            "models": ProductModel.objects.count(),
            "customers": User.objects.filter(groups__name="Customer").distinct().count(),
            "employees": User.objects.filter(groups__name="Employee").distinct().count(),
            "users": User.objects.count(),
            "stock": Product.objects.aggregate(total=Sum("stock"))["total"] or 0,
        })


class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all().order_by("name")
    serializer_class = BrandSerializer
    permission_classes = [IsEmployee]


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all().order_by("name")
    serializer_class = CategorySerializer
    permission_classes = [IsEmployee]


class ProductModelViewSet(viewsets.ModelViewSet):
    queryset = ProductModel.objects.select_related("brand", "category").prefetch_related("variants").order_by("-updated_at")
    serializer_class = ProductModelSerializer
    permission_classes = [IsEmployee]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("model").order_by("-updated_at")
    serializer_class = ProductSerializer
    permission_classes = [IsEmployee]


class PublicProductListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        items = Product.objects.select_related("model__brand", "model__category").filter(is_active=True)
        query = request.query_params.get("q", "").strip().lower()
        if query:
            items = items.filter(name__icontains=query)

        brand = request.query_params.get("brand")
        if brand:
            items = items.filter(model__brand__name=brand)
        category = request.query_params.get("category")
        if category:
            items = items.filter(model__category__name=category)

        minimum = request.query_params.get("min_price")
        maximum = request.query_params.get("max_price")
        if minimum:
            items = items.filter(price__gte=minimum)
        if maximum:
            items = items.filter(price__lte=maximum)

        sort = request.query_params.get("sort", "relevance")
        sort_fields = {
            "price_asc": "price",
            "price_desc": "-price",
            "name_asc": "name",
        }
        items = items.order_by(sort_fields.get(sort, "-updated_at"))

        try:
            page = max(1, int(request.query_params.get("page", "1")))
        except ValueError:
            page = 1
        page_size = 6
        start = (page - 1) * page_size
        page_items = items[start:start + page_size]
        results = []
        for product in page_items:
            model = product.model
            results.append({
                "id": str(product.sku),
                "name": product.name,
                "brand": model.brand.name,
                "category": [model.category.name],
                "categories": [model.category.name],
                "price": float(product.price),
                "original_price": None,
                "available_quantity": product.stock,
                "stock": product.stock,
                "image_url": model.image_url,
                "description": model.description,
                "specs": [],
                "variants": [],
            })

        brands = [{"value": name, "label": name, "count": count} for name, count in
                  Brand.objects.filter(is_active=True).annotate(
                      count=Count("models")
                  ).values_list("name", "count")]
        categories = [{"value": name, "label": name} for name in
                      Category.objects.filter(is_active=True).values_list("name", flat=True).distinct()]
        return Response({
            "count": items.count(),
            "next": start + page_size < items.count(),
            "results": results,
            "facets": {"brand": brands, "category": categories},
            "filter_fields": [
                {"name": "brand", "label": "Thuong hieu"},
                {"name": "category", "label": "Danh muc"},
                {"name": "min_price", "label": "Gia thap nhat"},
                {"name": "max_price", "label": "Gia cao nhat"},
            ],
            "sort_options": [
                {"value": "relevance", "label": "Lien quan"},
                {"value": "price_asc", "label": "Gia tang dan"},
                {"value": "price_desc", "label": "Gia giam dan"},
                {"value": "name_asc", "label": "Ten A-Z"},
            ],
        })


class PublicProductDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, product_id):
        try:
            product = Product.objects.select_related("model__brand", "model__category").get(
                sku=product_id,
                is_active=True,
            )
        except Product.DoesNotExist:
            return Response({"detail": "Khong tim thay laptop."}, status=404)
        model = product.model
        return Response({
            "id": str(product.sku),
            "name": product.name,
            "brand": model.brand.name,
            "categories": [model.category.name],
            "price": float(product.price),
            "stock": product.stock,
            "available_quantity": product.stock,
            "image_url": model.image_url,
            "images": [model.image_url] if model.image_url else [],
            "description": model.description,
            "specs": [],
            "variants": [{
                "id": str(product.sku),
                "name": product.name,
                "price": float(product.price),
                "stock": product.stock,
            }],
        })
