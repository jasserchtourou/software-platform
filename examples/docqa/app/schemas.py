from pydantic import BaseModel, ConfigDict, Field


class DocumentCreate(BaseModel):
    """What the client SENDS to create a document."""

    title: str = Field(min_length=1, max_length=200)


class DocumentOut(BaseModel):
    """What the API SENDS BACK. Never expose more than needed."""

    model_config = ConfigDict(from_attributes=True)  # can read a SQLAlchemy object

    id: int
    title: str
    status: str
