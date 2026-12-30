from rest_framework import serializers


class ChemistryRequestSerializer(serializers.Serializer):
    prompt = serializers.CharField(required=False, allow_blank=False)
    message = serializers.CharField(required=False, allow_blank=False)

    def validate(self, attrs):
        text = (attrs.get("prompt") or attrs.get("message") or "").strip()
        if not text:
            raise serializers.ValidationError("Fadlan qor maaddooyinka la isku darayo (prompt ama message).")
        attrs["prompt"] = text
        return attrs