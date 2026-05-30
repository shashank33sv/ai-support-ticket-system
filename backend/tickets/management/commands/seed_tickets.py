import random
from django.core.management.base import BaseCommand
from django.utils import timezone
from tickets.models import Ticket

class Command(BaseCommand):
    help = 'Seeds the database with sample support tickets'

    def handle(self, *args, **options):
        self.stdout.write('Seeding tickets...')
        
        # Clear existing
        Ticket.objects.all().delete()

        samples = [
            {
                "title": "Payment failed on checkout",
                "description": "I tried to subscribe to the Pro plan but the transaction was declined. I have checked with my bank and they said the issue is on the merchant side. Please help.",
                "category": Ticket.Category.BILLING,
                "priority": Ticket.Priority.HIGH,
                "status": Ticket.Status.OPEN
            },
            {
                "title": "Application crashes on startup",
                "description": "Ever since the last update (v1.2.4), the dashboard crashes immediately after I log in. I see a white screen and then the app closes. I am using Chrome on Windows 11.",
                "category": Ticket.Category.TECHNICAL,
                "priority": Ticket.Priority.CRITICAL,
                "status": Ticket.Status.IN_PROGRESS
            },
            {
                "title": "Cannot reset password",
                "description": "I click the forgot password link but I never receive the email. I've checked my spam folder and it's not there either. My account email is user@example.com.",
                "category": Ticket.Category.ACCOUNT,
                "priority": Ticket.Priority.MEDIUM,
                "status": Ticket.Status.OPEN
            },
            {
                "title": "New feature suggestion: Dark Mode",
                "description": "I really love the interface, but it's very bright at night. It would be great if you could add a dark mode toggle to the settings page.",
                "category": Ticket.Category.GENERAL,
                "priority": Ticket.Priority.LOW,
                "status": Ticket.Status.RESOLVED
            },
            {
                "title": "API returning 500 errors",
                "description": "The /api/v1/data endpoint is intermittently returning 500 Internal Server Error when we send large JSON payloads. This is blocking our integration.",
                "category": Ticket.Category.TECHNICAL,
                "priority": Ticket.Priority.CRITICAL,
                "status": Ticket.Status.IN_PROGRESS
            },
            {
                "title": "Inquiry about enterprise pricing",
                "description": "Our team is growing and we are interested in moving from the Team plan to an Enterprise license. Can you provide a quote for 50 seats?",
                "category": Ticket.Category.BILLING,
                "priority": Ticket.Priority.LOW,
                "status": Ticket.Status.CLOSED
            },
            {
                "title": "Permission issue on project folder",
                "description": "I am an admin but I cannot edit files in the 'Internal Project' folder. It says I don't have sufficient permissions. Please check my account settings.",
                "category": Ticket.Category.ACCOUNT,
                "priority": Ticket.Priority.MEDIUM,
                "status": Ticket.Status.IN_PROGRESS
            },
            {
                "title": "Documentation typo",
                "description": "There is a typo in the API documentation under the Authentication section. It says 'Beaer' instead of 'Bearer'. Just a small heads up!",
                "category": Ticket.Category.GENERAL,
                "priority": Ticket.Priority.LOW,
                "status": Ticket.Status.RESOLVED
            },
            {
                "title": "Refund request for accidental charge",
                "description": "I noticed a double charge on my credit card statement this month. I think I was billed twice for the same subscription. I would like a refund for the second charge.",
                "category": Ticket.Category.BILLING,
                "priority": Ticket.Priority.HIGH,
                "status": Ticket.Status.OPEN
            },
            {
                "title": "Slow load times in Europe",
                "description": "Our users in London and Berlin are reporting very high latency when using the platform. Is there a CDN issue or server latency in those regions?",
                "category": Ticket.Category.TECHNICAL,
                "priority": Ticket.Priority.MEDIUM,
                "status": Ticket.Status.OPEN
            }
        ]

        # Generate some more random ones to have ~20 total
        for i in range(10):
            ticket = Ticket.objects.create(
                title=f"Sample Issue #{i+11}",
                description=f"This is a sample description for an automatically generated ticket number {i+11}. It contains generic information for testing the dashboard breakdown.",
                category=random.choice(Ticket.Category.values),
                priority=random.choice(Ticket.Priority.values),
                status=random.choice(Ticket.Status.values)
            )

        for s in samples:
            Ticket.objects.create(**s)

        self.stdout.write(self.style.SUCCESS(f'Successfully seeded {Ticket.objects.count()} tickets.'))
