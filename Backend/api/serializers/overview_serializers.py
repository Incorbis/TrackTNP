from rest_framework import serializers


class AdminOverviewStatsSerializer(serializers.Serializer):
    """
    Response shape of GET /api/admin/overview-stats/.

    All package values are expressed in LPA (lakhs per annum) as stored on
    OfferLetter.package_value.
    """

    total_companies = serializers.IntegerField()
    open_drives = serializers.IntegerField()
    completed_drives = serializers.IntegerField()
    total_placements = serializers.IntegerField()
    total_students = serializers.IntegerField()
    active_students = serializers.IntegerField()
    total_staff = serializers.IntegerField()
    total_colleges = serializers.IntegerField()
    highest_package_lpa = serializers.FloatField()
    average_package_lpa = serializers.FloatField()
    placement_rate = serializers.FloatField()
