"""Dev seed: creates the demo menu idempotently.

Run manually (never on production startup):

    cd backend
    python -m app.seed

Safe to re-run. Data is dev-only; production should be seeded by the owner.

NOTE: the seed stores frontend-relative image URLs (/images/products/...), so the
images live in the frontend's public dir and are never fetched from the network.
"""
from __future__ import annotations

from decimal import Decimal

from sqlalchemy.orm import Session

from app.core.database import SessionLocal, create_all
from app.models import Category, Product, ProductAddon, ProductVariant
from app.services.utils import slugify

IMG = "/images/products"


def _product(
    category_id,
    name,
    description,
    image_url,
    base_price,
    *,
    is_bestseller=False,
    is_vegetarian=None,
    display_order=0,
    variants=None,
    addons=None,
):
    """Build a Product with its variants/add-ons (flushing via the caller)."""
    p = Product(
        category_id=category_id,
        name=name,
        description=description,
        image_url=image_url,
        base_price=Decimal(base_price),
        is_available=True,
        is_bestseller=is_bestseller,
        is_vegetarian=is_vegetarian,
        display_order=display_order,
    )
    # Variants and add-ons are attached by the caller after flush.
    return p, variants or [], addons or []


def seed(db: Session) -> None:
    create_all()
    if db.query(Category).first() is not None:
        print("Menu already seeded — skipping.")
        return

    burgers = Category(
        name="Burgers",
        slug=slugify("Burgers"),
        description="Hand-crafted burgers — fresh patties, crisp buns.",
        image_url=f"{IMG}/classic-burger.jpg",
        display_order=1,
        is_active=True,
    )
    pizzas = Category(
        name="Pizzas",
        slug=slugify("Pizzas"),
        description="Wood-fired pizzas — charred crust, rich sauce.",
        image_url=f"{IMG}/margherita-pizza.jpg",
        display_order=2,
        is_active=True,
    )
    drinks = Category(
        name="Beverages",
        slug=slugify("Beverages"),
        description="Cold drinks & coffee, served ice-cold.",
        image_url=f"{IMG}/iced-coffee.jpg",
        display_order=3,
        is_active=True,
    )
    db.add_all([burgers, pizzas, drinks])
    db.flush()

    # ---------- Burgers ----------
    classic, classic_variants, classic_addons = _product(
        burgers.id,
        "Classic Burger",
        "A juicy beef patty grilled on the flat top, topped with melted cheddar, crisp lettuce, tomato and house sauce on a glossy brioche bun.",
        f"{IMG}/classic-burger.jpg",
        "199.00",
        is_bestseller=True,
        is_vegetarian=False,
        display_order=1,
        variants=[("Large", "249.00"), ("Double", "329.00")],
        addons=[
            ("Extra Cheese", "50.00", 1),
            ("Extra Patty", "80.00", 1),
            ("Bacon Strip", "60.00", 1),
        ],
    )
    db.add(classic)
    db.flush()
    for v_name, v_price in classic_variants:
        db.add(ProductVariant(product_id=classic.id, name=v_name, price=Decimal(v_price), is_available=True))
    for a_name, a_price, a_max in classic_addons:
        db.add(ProductAddon(product_id=classic.id, name=a_name, additional_price=Decimal(a_price), is_available=True, max_select=a_max))

    veg, _veg_variants, veg_addons = _product(
        burgers.id,
        "Veggie Burger",
        "Crispy golden veggie patty — chickpea, corn and oats — with lettuce, tomato and house sauce on a soft bun. 100% plant-based.",
        f"{IMG}/veggie-burger.jpg",
        "179.00",
        is_bestseller=False,
        is_vegetarian=True,
        display_order=2,
        addons=[("Extra Cheese", "50.00", 1), ("Avocado Slice", "40.00", 1)],
    )
    db.add(veg)
    db.flush()
    for a_name, a_price, a_max in veg_addons:
        db.add(ProductAddon(product_id=veg.id, name=a_name, additional_price=Decimal(a_price), is_available=True, max_select=a_max))

    # ---------- Pizzas ----------
    marg, _marg_variants, marg_addons = _product(
        pizzas.id,
        "Margherita Pizza",
        "Classic wood-fired Margherita — San Marzano tomato sauce, fresh fior di latte mozzarella and basil, baked until the crust is charred at the edges.",
        f"{IMG}/margherita-pizza.jpg",
        "299.00",
        is_bestseller=True,
        is_vegetarian=True,
        display_order=1,
        variants=[("Large", "399.00")],
        addons=[("Extra Cheese", "70.00", 1), ("Mushrooms", "60.00", 1)],
    )
    db.add(marg)
    db.flush()
    db.add(ProductVariant(product_id=marg.id, name="Large", price=Decimal("399.00"), is_available=True))
    for a_name, a_price, a_max in marg_addons:
        db.add(ProductAddon(product_id=marg.id, name=a_name, additional_price=Decimal(a_price), is_available=True, max_select=a_max))

    pepperoni, _pepperoni_variants, pepperoni_addons = _product(
        pizzas.id,
        "Pepperoni Pizza",
        "Classic Margherita base loaded with crispy pepperoni, mozzarella and a touch of oregano — the owner's most-ordered pizza.",
        f"{IMG}/pepperoni-pizza.jpg",
        "349.00",
        is_bestseller=True,
        is_vegetarian=False,
        display_order=2,
        variants=[("Large", "449.00")],
        addons=[("Extra Pepperoni", "90.00", 1), ("Extra Cheese", "70.00", 1)],
    )
    db.add(pepperoni)
    db.flush()
    db.add(ProductVariant(product_id=pepperoni.id, name="Large", price=Decimal("449.00"), is_available=True))
    for a_name, a_price, a_max in pepperoni_addons:
        db.add(ProductAddon(product_id=pepperoni.id, name=a_name, additional_price=Decimal(a_price), is_available=True, max_select=a_max))

    # ---------- Beverages ----------
    cola, _v, _a = _product(
        drinks.id,
        "Cold Cola",
        "330ml of chilled cola — served ice-cold, zero fuss.",
        f"{IMG}/cold-cola.jpg",
        "60.00",
        is_bestseller=False,
        is_vegetarian=None,
        display_order=1,
    )
    db.add(cola)
    db.flush()

    iced, _v2, _a2 = _product(
        drinks.id,
        "Iced Coffee",
        "Slow-brewed cold coffee layered over milk and ice, with a pinch of sugar. Refreshingly bold.",
        f"{IMG}/iced-coffee.jpg",
        "119.00",
        is_bestseller=False,
        is_vegetarian=None,
        display_order=2,
        addons=[("Extra Shot", "40.00", 1)],
    )
    db.add(iced)
    db.flush()
    for a_name, a_price, a_max in [("Extra Shot", "40.00", 1)]:
        db.add(ProductAddon(product_id=iced.id, name=a_name, additional_price=Decimal(a_price), is_available=True, max_select=a_max))

    db.commit()
    print("Menu seeded (Burgers x2, Pizzas x2, Beverages x2).")


if __name__ == "__main__":
    with SessionLocal() as db:
        seed(db)
