import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

SECRET = "change-me"  # in production: loaded from a secret manager, never in code

bearer = HTTPBearer()


class CurrentUser(BaseModel):
    user_id: int
    tenant_id: int


def get_current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)) -> CurrentUser:
    try:
        claims = jwt.decode(creds.credentials, SECRET, algorithms=["HS256"], audience="docqa")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return CurrentUser(user_id=int(claims["sub"]), tenant_id=claims["tenant_id"])
