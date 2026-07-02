"""Aggregate API router."""

from fastapi import APIRouter

from app.api.routes import auth, beliefs, reviews, stats

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(beliefs.router)
api_router.include_router(reviews.router)
api_router.include_router(stats.router)
