import json
from unittest.mock import patch, MagicMock
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from .models import Ticket

class TicketModelTest(TestCase):
    def test_ticket_creation(self):
        ticket = Ticket.objects.create(
            title="Test Ticket",
            description="Test Description",
            category=Ticket.Category.TECHNICAL,
            priority=Ticket.Priority.HIGH
        )
        self.assertEqual(ticket.title, "Test Ticket")
        self.assertEqual(ticket.status, Ticket.Status.OPEN)

class TicketStatsTest(APITestCase):
    def setUp(self):
        Ticket.objects.create(title="T1", description="D1", category="billing", priority="low", status="open")
        Ticket.objects.create(title="T2", description="D2", category="billing", priority="high", status="open")
        Ticket.objects.create(title="T3", description="D3", category="technical", priority="critical", status="closed")

    def test_stats_aggregation(self):
        url = '/api/tickets/stats/'
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        data = response.data
        self.assertEqual(data['total_tickets'], 3)
        self.assertEqual(data['open_tickets'], 2)
        self.assertEqual(data['category_breakdown']['billing'], 2)
        self.assertEqual(data['priority_breakdown']['critical'], 1)

class TicketClassifyTest(APITestCase):
    @patch('openai.OpenAI')
    @patch('google.generativeai.GenerativeModel')
    def test_classify_mock_openai(self, mock_gemini, mock_openai):
        # Disable Gemini first to force OpenAI fallback
        with patch('django.conf.settings.GEMINI_API_KEY', None):
            with patch('django.conf.settings.OPENAI_API_KEY', 'fake-key'):
                # Mock OpenAI Response
                mock_client = MagicMock()
                mock_openai.return_value = mock_client
                
                mock_response = MagicMock()
                mock_response.choices = [MagicMock(message=MagicMock(content=json.dumps({
                    "category": "technical",
                    "priority": "high"
                })))]
                mock_client.chat.completions.create.return_value = mock_response

                url = '/api/tickets/classify/'
                response = self.client.post(url, {'description': 'My app is crashing repeatedly.'}, format='json')
                
                self.assertEqual(response.status_code, status.HTTP_200_OK)
                self.assertEqual(response.data['suggested_category'], 'technical')
                self.assertEqual(response.data['suggested_priority'], 'high')

    def test_classify_no_key(self):
        with patch('django.conf.settings.GEMINI_API_KEY', None):
            with patch('django.conf.settings.OPENAI_API_KEY', None):
                url = '/api/tickets/classify/'
                response = self.client.post(url, {'description': 'Something is broken'}, format='json')
                self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)