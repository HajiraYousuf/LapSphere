
from django.urls import path
from .views import react_view, tutor_view, physics_view

urlpatterns = [
    path("react/", react_view, name="react"),
    path("tutor/", tutor_view, name="tutor"),
    path("physics/", physics_view, name="physics"),
]
