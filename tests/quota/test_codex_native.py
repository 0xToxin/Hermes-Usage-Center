# From hermes-model-usage-status by Wooho Park (MIT), with changes. See THIRD_PARTY_NOTICES.md.
import sys
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import agent.account_usage  # noqa: F401, E402
from usage_center.quota.service import fetch_codex_rate_limits
from usage_center.quota.core import normalize_codex_result


class NativeCodexTests(unittest.TestCase):
    def test_reads_hermes_subscription_without_codex_cli(self):
        snapshot = SimpleNamespace(raw={'rate_limit': {
            'primary_window': {'used_percent': 12, 'limit_window_seconds': 18000, 'reset_at': 2000000000},
            'secondary_window': {'used_percent': 34, 'limit_window_seconds': 604800, 'reset_at': 2000500000},
        }})
        with patch('agent.account_usage.fetch_account_usage', return_value=snapshot) as fetch, patch('subprocess.Popen', side_effect=AssertionError('CLI must not run')):
            result = normalize_codex_result(fetch_codex_rate_limits(), observed_at=1)
        fetch.assert_called_once_with('openai-codex', read_only=True)
        self.assertEqual([w['label'] for w in result['windows']], ['5h', 'Week'])
        self.assertEqual([w['remaining_percent'] for w in result['windows']], [88, 66])
        self.assertEqual(result['windows'][0]['resets_at'], 2000000000)

    def test_missing_native_usage_fails_with_safe_error(self):
        with patch('agent.account_usage.fetch_account_usage', return_value=None):
            with self.assertRaisesRegex(RuntimeError, '^codex_usage_unavailable$'):
                fetch_codex_rate_limits()

    def test_native_auth_does_not_require_cli(self):
        from usage_center.quota.service import UsageService
        import tempfile
        with tempfile.TemporaryDirectory() as folder:
            service = UsageService(Path(folder), auth_checker=lambda _: {'state': 'unavailable', 'action_available': False})
            self.assertEqual(service._authentication_status('codex', {'status': 'current', 'source': 'Hermes Codex usage API'}), {'state': 'authenticated', 'action_available': False})

if __name__ == '__main__':
    unittest.main()
