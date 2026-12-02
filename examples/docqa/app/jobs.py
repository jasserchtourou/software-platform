from fastapi import APIRouter, BackgroundTasks, status

router = APIRouter()
STATUS: dict[int, str] = {}


def process_document(doc_id: int) -> None:
    # parse → chunk → embed would happen here (slow!)
    STATUS[doc_id] = "done"


@router.post("/documents/{doc_id}/process", status_code=status.HTTP_202_ACCEPTED)
def start_processing(doc_id: int, background: BackgroundTasks):
    STATUS[doc_id] = "queued"
    background.add_task(process_document, doc_id)  # runs AFTER the response is sent
    return {"doc_id": doc_id, "status": "queued"}


@router.get("/documents/{doc_id}/status")
def get_status(doc_id: int):
    return {"doc_id": doc_id, "status": STATUS.get(doc_id, "unknown")}
