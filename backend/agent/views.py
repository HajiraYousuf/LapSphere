from __future__ import annotations

import json
import logging

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST
from pydantic import ValidationError
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .schemas import ReactRequest, TutorRequest
from .service import run_chemistry_agent
from .tutor import run_tutor_chat

logger = logging.getLogger(__name__)


@csrf_exempt
@require_POST
def tutor_view(request):
    try:
        payload = json.loads(request.body.decode("utf-8"))
        parsed = TutorRequest.model_validate(payload)
    except Exception as exc:
        return JsonResponse({"error": f"Payload khaldan: {exc}"}, status=400)

    messages = [m.model_dump() for m in parsed.messages]
    if not messages and parsed.message:
        messages = [{"role": "user", "content": parsed.message}]

    result = run_tutor_chat(
        messages=messages,
        student=parsed.student,
    )
    return JsonResponse(result, status=200, json_dumps_params={"ensure_ascii": False})


@api_view(["POST"])
def react_view(request):
    try:
        payload = ReactRequest.model_validate(request.data)
    except ValidationError as exc:
        return Response(
            {"error": "Payload-ka la soo diray ma saxna.", "details": exc.errors()},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        result = run_chemistry_agent(
            prompt=payload.prompt,
            student=payload.student,
            temperature_c=payload.temperature_c,
            tubes=payload.tubes,
        )
        return Response(result, status=status.HTTP_200_OK)
    except Exception as exc:
        logger.exception("Chemistry agent failed")
        return Response(
            {"error": "Cilad ayaa dhacday.", "detail": str(exc)},
            status=status.HTTP_502_BAD_GATEWAY,
        )

# ============================================================
# LABSPHERE PHYSICS VIEW
# Append to existing views.py
# ============================================================

import json
import logging

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .service import run_physics_agent

physics_logger = logging.getLogger(__name__)


@csrf_exempt
@require_POST
def physics_view(request):

    try:
        try:
            body = json.loads(
                request.body.decode("utf-8") or "{}"
            )

        except (UnicodeDecodeError, json.JSONDecodeError):
            return JsonResponse(
                {
                    "success": False,
                    "error": "Invalid JSON request.",
                },
                status=400,
            )

        prompt = str(body.get("prompt", "")).strip()

        if not prompt:
            return JsonResponse(
                {
                    "success": False,
                    "error": "Please enter a Physics experiment prompt.",
                },
                status=400,
            )

        if len(prompt) > 1200:
            return JsonResponse(
                {
                    "success": False,
                    "error": "Prompt is too long.",
                },
                status=400,
            )

        plan = run_physics_agent(prompt)

        return JsonResponse(
            {
                "success": True,
                "plan": plan,
            },
            status=200,
        )

    except ValueError as error:

        return JsonResponse(
            {
                "success": False,
                "error": str(error),
            },
            status=422,
        )

    except Exception:

        physics_logger.exception(
            "LabSphere Physics Agent error"
        )

        return JsonResponse(
            {
                "success": False,
                "error": (
                    "Physics Agent failed. Check backend logs "
                    "and API configuration."
                ),
            },
            status=500,
        )
