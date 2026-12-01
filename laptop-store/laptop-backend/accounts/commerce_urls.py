from django.urls import re_path
from . import commerce_views as views

# No redirect for write methods: the existing React services omit trailing slashes.
urlpatterns = [
    re_path(r"^cart/?$", views.CartView.as_view(), name="cart"),
    re_path(r"^cart/preview/?$", views.CartPreviewView.as_view(), name="cart-preview"),
    re_path(r"^cart/merge/?$", views.CartMergeView.as_view(), name="cart-merge"),
    re_path(r"^cart/items/?$", views.CartItemsView.as_view(), name="cart-items"),
    re_path(r"^cart/items/(?P<sku>.+?)$", views.CartItemView.as_view(), name="cart-item"),
    re_path(r"^orders/?$", views.OrdersView.as_view(), name="orders"),
    re_path(r"^orders/(?P<order_id>[1-9][0-9]{0,17})/?$", views.OrderDetailView.as_view(), name="order-detail"),
    re_path(r"^products/(?P<sku>[^/]+)/reviews/?$", views.ProductReviewsView.as_view(), name="product-reviews"),
]
