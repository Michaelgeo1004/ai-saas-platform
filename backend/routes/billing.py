"""Stripe Checkout and webhooks."""

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from sqlalchemy.orm import Session

import schemas
from auth import get_current_user
from database import get_db
from models import User
from payments.stripe_service import create_checkout_session, handle_webhook_payload

router = APIRouter(prefix="/billing", tags=["billing"])


@router.post("/checkout", response_model=schemas.CheckoutResponse)
def checkout_pro(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    if current.plan == "pro":
        raise HTTPException(status_code=400, detail="Already on Pro")
    try:
        url = create_checkout_session(db, current)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e)) from e
    return schemas.CheckoutResponse(checkout_url=url)


@router.post("/upgrade", response_model=schemas.CheckoutResponse)
def upgrade_to_pro(db: Session = Depends(get_db), current: User = Depends(get_current_user)):
    """Alias for checkout — starts Stripe subscription for Pro."""
    if current.plan == "pro":
        raise HTTPException(status_code=400, detail="Already on Pro")
    try:
        url = create_checkout_session(db, current)
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e)) from e
    return schemas.CheckoutResponse(checkout_url=url)


@router.post("/webhook")
async def stripe_webhook(
    request: Request,
    db: Session = Depends(get_db),
    stripe_signature: str | None = Header(default=None, alias="stripe-signature"),
):
    payload = await request.body()
    try:
        handle_webhook_payload(payload, stripe_signature, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    except RuntimeError as e:
        raise HTTPException(status_code=503, detail=str(e)) from e
    return {"ok": True}
