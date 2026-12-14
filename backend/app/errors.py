"""Error codes the API's endpoints return.

One constant per error: its HTTP status and the message the client sees, so a route can
declare it once in its `responses=` and whoever implements the handler raises it with
`HTTPException(*ERROR)` instead of inventing the wording a second time.
"""

from fastapi import status

# GET /auth/sso/callback (AC-002): the identity provider rejected the assertion/code, or
# it accepted it but the identity it returned is not on the application's authorised
# staff list. Either way no bearer token is given and no session is created.
SSO_SIGN_IN_FAILED = (
    status.HTTP_401_UNAUTHORIZED,
    "Sign-in failed: the identity provider rejected the request, or this identity is not authorised.",
)

# GET /me: no bearer token, or one that does not resolve to a live session.
NOT_SIGNED_IN = (
    status.HTTP_401_UNAUTHORIZED,
    "Sign in first.",
)
