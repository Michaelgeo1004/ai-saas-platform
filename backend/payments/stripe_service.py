"""Stripe Checkout and webhook helpers for Pro subscription."""

import stripe
from sqlalchemy.orm import Session

from config import get_settings
from models import Subscription, User

settings = get_settings()
stripe.api_key = settings.STRIPE_SECRET_KEY


def create_checkout_session(db: Session, user: User) -> str:
    if not settings.STRIPE_SECRET_KEY or not settings.STRIPE_PRICE_ID_PRO:
        raise RuntimeError("Stripe is not configured")

    if not user.stripe_customer_id:
        customer = stripe.Customer.create(email=user.email, metadata={"user_id": str(user.id)})
        user.stripe_customer_id = customer.id
        db.add(user)
        db.commit()
        db.refresh(user)

    session = stripe.checkout.Session.create(
        mode="subscription",
        customer=user.stripe_customer_id,
        line_items=[{"price": settings.STRIPE_PRICE_ID_PRO, "quantity": 1}],
        success_url=f"{settings.FRONTEND_URL}/dashboard?checkout=success",
        cancel_url=f"{settings.FRONTEND_URL}/pricing?checkout=cancel",
        metadata={"user_id": str(user.id)},
    )
    if not session.url:
        raise RuntimeError("Stripe did not return a checkout URL")
    return session.url


def handle_webhook_payload(payload: bytes, sig_header: str | None, db: Session) -> None:
    if not settings.STRIPE_WEBHOOK_SECRET:
        raise RuntimeError("Webhook secret not configured")

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header or "", settings.STRIPE_WEBHOOK_SECRET
        )
    except stripe.error.SignatureVerificationError as e:
        raise ValueError("Invalid Stripe signature") from e

    etype = event["type"]
    data = event["data"]["object"]

    if etype == "checkout.session.completed":
        user_id = int(data.get("metadata", {}).get("user_id", "0"))
        customer_id = data.get("customer")
        sub_id = data.get("subscription")
        user = db.query(User).filter(User.id == user_id).first()
        if user and customer_id:
            user.stripe_customer_id = customer_id
            user.plan = "pro"
            db.add(user)
            if sub_id:
                existing = (
                    db.query(Subscription)
                    .filter(Subscription.stripe_subscription_id == sub_id)
                    .first()
                )
                if existing:
                    existing.status = "active"
                    existing.plan = "pro"
                    db.add(existing)
                else:
                    db.add(
                        Subscription(
                            user_id=user.id,
                            stripe_subscription_id=sub_id,
                            stripe_price_id=settings.STRIPE_PRICE_ID_PRO,
                            status="active",
                            plan="pro",
                        )
                    )
            db.commit()
        return

    if etype in ("customer.subscription.updated", "customer.subscription.deleted"):
        sub_id = data.get("id")
        status_s = data.get("status", "inactive")
        customer_id = data.get("customer")
        user = db.query(User).filter(User.stripe_customer_id == customer_id).first()
        if not user:
            return
        sub_row = db.query(Subscription).filter(Subscription.stripe_subscription_id == sub_id).first()
        if sub_row:
            sub_row.status = status_s
            db.add(sub_row)
        if status_s in ("canceled", "unpaid", "incomplete_expired"):
            user.plan = "free"
            db.add(user)
        elif status_s == "active":
            user.plan = "pro"
            db.add(user)
        db.commit()
