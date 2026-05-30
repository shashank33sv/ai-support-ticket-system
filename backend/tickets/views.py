import os
import json
import logging

from django.conf import settings
from django.db.models import Count, Avg
from django.db.models.functions import TruncDate
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics, status
from rest_framework.filters import SearchFilter
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Ticket
from .serializers import TicketSerializer

logger = logging.getLogger(__name__)


# POST /api/tickets/  GET /api/tickets/
class TicketListCreateView(generics.ListCreateAPIView):
    queryset = Ticket.objects.all().order_by('-created_at')
    serializer_class = TicketSerializer
    filter_backends = [DjangoFilterBackend, SearchFilter]
    filterset_fields = ['category', 'priority', 'status']
    search_fields = ['title', 'description']


# PATCH /api/tickets/<id>/
class TicketUpdateView(generics.UpdateAPIView):
    queryset = Ticket.objects.all()
    serializer_class = TicketSerializer
    http_method_names = ['patch']


# GET /api/tickets/stats/
class TicketStatsView(APIView):
    def get(self, request):
        total_tickets = Ticket.objects.count()
        open_tickets = Ticket.objects.filter(status=Ticket.Status.OPEN).count()

        tickets_per_day = (
            Ticket.objects
            .annotate(day=TruncDate('created_at'))
            .values('day')
            .annotate(count=Count('id'))
        )
        avg_tickets_per_day = tickets_per_day.aggregate(avg=Avg('count'))['avg'] or 0

        priority_breakdown = {
            p: 0 for p in ['low', 'medium', 'high', 'critical']
        }
        priority_breakdown.update(dict(
            Ticket.objects.values('priority').annotate(count=Count('id')).values_list('priority', 'count')
        ))

        category_breakdown = {
            c: 0 for c in Ticket.Category.values
        }
        category_breakdown.update(dict(
            Ticket.objects.values('category').annotate(count=Count('id')).values_list('category', 'count')
        ))

        status_breakdown = {
            s: 0 for s in Ticket.Status.values
        }
        status_breakdown.update(dict(
            Ticket.objects.values('status').annotate(count=Count('id')).values_list('status', 'count')
        ))

        return Response({
            'total_tickets': total_tickets,
            'open_tickets': open_tickets,
            'avg_tickets_per_day': round(avg_tickets_per_day, 1),
            'priority_breakdown': priority_breakdown,
            'category_breakdown': category_breakdown,
            'status_breakdown': status_breakdown,
        })


# POST /api/tickets/classify/
class TicketClassifyView(APIView):
    """
    Accepts { "description": "..." } and returns LLM-suggested category + priority.
    Uses Google Gemini 1.5 Flash (preferred) or OpenAI GPT-4o-mini as fallback.
    """

    PROMPT_TEMPLATE = """You are a professional support ticket triage agent.
Categorize and prioritize the following ticket description based on defined business rules.

Allowed Categories:
- billing: Payments, invoices, subscriptions, or refund requests.
- technical: Errors, crashing, bugs, API issues, or performance problems.
- account: Authentication, password resets, permissions, or profile issues.
- general: General feedback, feature requests, or non-technical questions.

Allowed Priorities:
- critical: Total blocker, security vulnerabilities, or data loss.
- high: Significant functionality broken with no workaround.
- medium: Functional issues with a known workaround.
- low: Cosmetical issues, feature requests, or minor questions.

JSON Response Format:
{
  "category": "string",
  "priority": "string"
}

Task: Respond ONLY with the JSON object for the description below.

Description:
[[DESCRIPTION]]"""

    def post(self, request):
        description = request.data.get('description', '').strip()
        if not description:
            return Response({'error': 'description is required'}, status=status.HTTP_400_BAD_REQUEST)

        # Sanitize description: limit length and prevent potential prompt injection/malformed input
        # No actual re-parsing happens in .format(), but we truncate for token efficiency
        description_snippet = description[:2000] 

        # Try Gemini First
        gemini_key = settings.GEMINI_API_KEY
        if gemini_key:
            try:
                import google.generativeai as genai
                genai.configure(api_key=gemini_key)
                model = genai.GenerativeModel('gemini-1.5-flash')
                
                response = model.generate_content(
                    self.PROMPT_TEMPLATE.replace("[[DESCRIPTION]]", description_snippet),
                    generation_config=genai.types.GenerationConfig(
                        temperature=0.1,
                        response_mime_type="application/json",
                    )
                )
                
                result = json.loads(response.text)
                return self._format_response(result)
            except Exception as e:
                logger.error('Gemini classification failed: %s', e)

        # Fallback to OpenAI
        openai_key = settings.OPENAI_API_KEY
        if openai_key:
            try:
                import openai
                client = openai.OpenAI(api_key=openai_key)
                response = client.chat.completions.create(
                    model='gpt-4o-mini',
                    messages=[{'role': 'user', 'content': self.PROMPT_TEMPLATE.replace("[[DESCRIPTION]]", description_snippet)}],
                    temperature=0.1,
                    response_format={"type": "json_object"}
                )
                result = json.loads(response.choices[0].message.content)
                return self._format_response(result)
            except Exception as e:
                logger.error('OpenAI classification failed: %s', e)

        return Response({'error': 'No LLM service configured or available'}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

    def _format_response(self, result):
        category = result.get('category', '').lower()
        priority = result.get('priority', '').lower()

        valid_categories = [c[0] for c in Ticket.Category.choices]
        valid_priorities = [p[0] for p in Ticket.Priority.choices]

        if category not in valid_categories: category = 'general'
        if priority not in valid_priorities: priority = 'medium'

        return Response({
            'suggested_category': category,
            'suggested_priority': priority,
        })
