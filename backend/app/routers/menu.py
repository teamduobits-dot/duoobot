"""Menu routes: public browsing + admin management."""
from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.auth import get_current_admin
from app.core.database import get_db
from app.core.exceptions import not_found
from app.models import AdminUser, Category, Product, ProductVariant
from app.schemas.menu import (
    CategoryCreate,
    CategoryRead,
    CategoryUpdate,
    MenuCategoryWithProducts,
    ProductCreate,
    ProductRead,
    ProductSummary,
    ProductUpdate,
    ProductVariantCreate,
    ProductAddonCreate,
)
from app.services.utils import slugify

router = APIRouter(tags=["menu"])
admin_router = APIRouter(prefix="/admin", tags=["admin"])


def _product_summary(product: Product) -> ProductSummary:
    min_variant = None
    if product.variants:
        available = [v.price for v in product.variants if v.is_available]
        if available:
            min_variant = min(available)
    return ProductSummary(
        id=product.id,
        category_id=product.category_id,
        name=product.name,
        description=product.description,
        image_url=product.image_url,
        base_price=product.base_price,
        is_available=product.is_available,
        is_bestseller=product.is_bestseller,
        is_vegetarian=product.is_vegetarian,
        display_order=product.display_order,
        min_variant_price=min_variant,
    )


# ===================== Public =====================
@router.get("/menu", response_model=list[MenuCategoryWithProducts])
def get_menu(
    only_available: bool = Query(True),
    db: Session = Depends(get_db),
):
    categories = (
        db.query(Category).filter(Category.is_active.is_(True)).order_by(Category.display_order, Category.name).all()
    )
    result: list[MenuCategoryWithProducts] = []
    for cat in categories:
        query = db.query(Product).filter(Product.category_id == cat.id)
        if only_available:
            query = query.filter(Product.is_available.is_(True))
        query = query.order_by(Product.display_order, Product.name)
        products = [_product_summary(p) for p in query.all()]
        result.append(
            MenuCategoryWithProducts(
                id=cat.id,
                name=cat.name,
                slug=cat.slug,
                description=cat.description,
                image_url=cat.image_url,
                display_order=cat.display_order,
                products=products,
            )
        )
    return result


@router.get("/categories", response_model=list[CategoryRead])
def list_categories(db: Session = Depends(get_db)):
    categories = (
        db.query(Category).filter(Category.is_active.is_(True)).order_by(Category.display_order, Category.name).all()
    )
    counts = (
        db.query(Product.category_id, func.count(Product.id))
        .filter(Product.is_available.is_(True))
        .group_by(Product.category_id)
        .all()
    )
    count_map = {cid: cnt for cid, cnt in counts}
    return [
        CategoryRead(
            id=c.id,
            name=c.name,
            slug=c.slug,
            description=c.description,
            image_url=c.image_url,
            display_order=c.display_order,
            is_active=c.is_active,
            product_count=count_map.get(c.id, 0),
        )
        for c in categories
    ]


@router.get("/products/{product_id}", response_model=ProductRead)
def get_product(product_id: uuid.UUID, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if product is None:
        raise not_found("Product not found")
    return product


# ===================== Admin =====================
@admin_router.post("/categories", response_model=CategoryRead, status_code=201)
def create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    slug = payload.slug or slugify(payload.name)
    if db.query(Category).filter(Category.slug == slug).first() is not None:
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"
    cat = Category(
        name=payload.name,
        slug=slug,
        description=payload.description,
        image_url=payload.image_url,
        display_order=payload.display_order,
        is_active=payload.is_active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@admin_router.patch("/categories/{category_id}", response_model=CategoryRead)
def update_category(
    category_id: uuid.UUID,
    payload: CategoryUpdate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    cat = db.get(Category, category_id)
    if cat is None:
        raise not_found("Category not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(cat, field, value)
    db.commit()
    db.refresh(cat)
    return cat


@admin_router.delete("/categories/{category_id}", status_code=204)
def deactivate_category(
    category_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    cat = db.get(Category, category_id)
    if cat is None:
        raise not_found("Category not found")
    cat.is_active = False
    db.commit()


@admin_router.post("/products", response_model=ProductRead, status_code=201)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    category = db.get(Category, payload.category_id)
    if category is None:
        raise not_found("Category not found")

    product = Product(
        category_id=payload.category_id,
        name=payload.name,
        description=payload.description,
        image_url=payload.image_url,
        base_price=payload.base_price,
        is_available=payload.is_available,
        is_bestseller=payload.is_bestseller,
        is_vegetarian=payload.is_vegetarian,
        display_order=payload.display_order,
    )
    db.add(product)
    db.flush()

    for v in payload.variants:
        db.add(
            ProductVariant(
                product_id=product.id,
                name=v.name,
                price=v.price,
                is_available=v.is_available,
            )
        )
    for a in payload.addons:
        from app.models import ProductAddon

        db.add(
            ProductAddon(
                product_id=product.id,
                name=a.name,
                additional_price=a.additional_price,
                is_available=a.is_available,
                is_required=a.is_required,
                max_select=a.max_select,
            )
        )

    db.commit()
    db.refresh(product)
    return product


@admin_router.patch("/products/{product_id}", response_model=ProductRead)
def update_product(
    product_id: uuid.UUID,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    product = db.get(Product, product_id)
    if product is None:
        raise not_found("Product not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(product, field, value)
    db.commit()
    db.refresh(product)
    return product


@admin_router.post("/products/{product_id}/variants", status_code=201)
def add_variant(
    product_id: uuid.UUID,
    payload: ProductVariantCreate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    product = db.get(Product, product_id)
    if product is None:
        raise not_found("Product not found")
    variant = ProductVariant(
        product_id=product.id,
        name=payload.name,
        price=payload.price,
        is_available=payload.is_available,
    )
    db.add(variant)
    db.commit()
    db.refresh(variant)
    return variant


@admin_router.post("/products/{product_id}/addons", status_code=201)
def add_addon(
    product_id: uuid.UUID,
    payload: ProductAddonCreate,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    from app.models import ProductAddon

    product = db.get(Product, product_id)
    if product is None:
        raise not_found("Product not found")
    addon = ProductAddon(
        product_id=product.id,
        name=payload.name,
        additional_price=payload.additional_price,
        is_available=payload.is_available,
        is_required=payload.is_required,
        max_select=payload.max_select,
    )
    db.add(addon)
    db.commit()
    db.refresh(addon)
    return addon
