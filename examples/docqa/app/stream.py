import asyncio

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

router = APIRouter()


async def fake_llm_tokens(question: str):
    for token in ["The ", "notice ", "period ", "is ", "30 ", "days."]:
        await asyncio.sleep(0.01)  # a real LLM SDK streams tokens like this
        yield token


@router.get("/ask/stream")
async def ask_stream(q: str):
    async def events():
        async for token in fake_llm_tokens(q):
            yield f"data: {token}\n\n"  # one SSE event per token
        yield "data: [DONE]\n\n"

    return StreamingResponse(events(), media_type="text/event-stream")
