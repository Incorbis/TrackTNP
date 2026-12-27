from rest_framework import serializers


class StudentOverviewStatsSerializer(serializers.Serializer):
    """
    Response shape of GET /api/student/overview-stats/.

    Package values are in LPA, mirroring OfferLetter.package_value.
    """

    applied_drives = serializers.IntegerField()
    eligible_open_drives = serializers.IntegerField()
    internships = serializers.IntegerField()
    certifications = serializers.IntegerField()
    projects = serializers.IntegerField()
    offer_letters = serializers.IntegerField()
    placements = serializers.IntegerField()
    internship_selections = serializers.IntegerField()
    highest_package_lpa = serializers.FloatField()
    average_package_lpa = serializers.FloatField()
    is_placed = serializers.BooleanField()
