from fastapi import FastAPI, Request
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import config, models  # noqa: F401  (models register tables on Base)
from .database import Base, engine
from .routers import documents, simplify

Base.metadata.create_all(bind=engine)

app = FastAPI(title="ClearRead API")

origins = ["http://localhost:5173"]
if config.FRONTEND_ORIGIN:
    origins.append(config.FRONTEND_ORIGIN)
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    if any(error["loc"] == ("body", "text") for error in exc.errors()):
        return JSONResponse(status_code=422, content={"detail": "Text must be 1-6000 characters."})
    return JSONResponse(status_code=422, content={"detail": jsonable_encoder(exc.errors())})


@app.get("/api/health")
def health():
    return {"status": "ok"}


app.include_router(simplify.router)
app.include_router(documents.router)
