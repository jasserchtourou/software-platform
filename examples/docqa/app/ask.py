from typing import Protocol


class DocumentStore(Protocol):
    def get_text(self, doc_id: int) -> str: ...


class LLMClient(Protocol):
    def complete(self, prompt: str) -> str: ...


class AskQuestion:
    """Use case: answer a question about one contract."""

    def __init__(self, store: DocumentStore, llm: LLMClient):
        self.store = store
        self.llm = llm

    def run(self, doc_id: int, question: str) -> str:
        text = self.store.get_text(doc_id)
        prompt = f"Answer using only this contract:\n{text}\n\nQuestion: {question}"
        return self.llm.complete(prompt)
