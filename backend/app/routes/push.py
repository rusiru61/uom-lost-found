from fastapi import APIRouter, Depends, Request

from app.schemas.push import PushConfig, PushEndpoint, PushResult, PushSubscriptionIn
from app.services import push as push_service
from app.utils.auth import get_current_user
from app.utils.rate_limit import limiter, user_or_ip

router = APIRouter(tags=["Push"])


@router.get("/push/config", response_model=PushConfig)
async def push_config():
    return push_service.config()


@router.post("/me/push-subscriptions")
@limiter.limit("30/hour", key_func=user_or_ip)
async def subscribe(
    request: Request,
    data: PushSubscriptionIn,
    user_id: str = Depends(get_current_user),
):
    return await push_service.save_subscription(user_id, data)


@router.post("/me/push-subscriptions/unsubscribe")
async def unsubscribe(data: PushEndpoint, user_id: str = Depends(get_current_user)):
    return await push_service.remove_subscription(user_id, data.endpoint)


@router.post("/me/push-test", response_model=PushResult)
@limiter.limit("5/hour", key_func=user_or_ip)
async def push_test(request: Request, user_id: str = Depends(get_current_user)):
    return await push_service.send_test(user_id)