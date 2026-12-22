# From hermes-model-usage-status by Wooho Park (MIT), with changes. See THIRD_PARTY_NOTICES.md.
from __future__ import annotations

import unittest

from usage_center.quota.core import normalize_antigravity_result

NOW = 1_795_800_000


def sample_payload() -> dict:
    return {
        "command": {
            "data": {
                "groups": [
                    {
                        "name": "Gemini Models",
                        "buckets": [
                            {
                                "id": "gemini-weekly",
                                "name": "Weekly Limit Remaining",
                                "window": "weekly",
                                "remaining_fraction": 0.9,
                                "reset_time": "2026-12-05T09:29:04Z",
                            },
                            {
                                "id": "gemini-5h",
                                "name": "Five Hour Limit Remaining",
                                "window": "5h",
                                "remaining_fraction": 0.5,
                                "reset_time": "2026-11-28T14:29:04Z",
                            },
                        ],
                    },
                    {
                        "name": "Claude and GPT models",
                        "buckets": [
                            {
                                "id": "3p-weekly",
                                "window": "weekly",
                                "remaining_fraction": 1,
                                "reset_time": "1970-01-01T00:00:00Z",
                            }
                        ],
                    },
                ]
            }
        }
    }


class AntigravityNormalizationTests(unittest.TestCase):
    def test_windows_are_normalized_and_unused_groups_are_dropped(self) -> None:
        result = normalize_antigravity_result(sample_payload(), NOW)

        self.assertEqual(result["id"], "antigravity")
        self.assertEqual(result["status"], "current")
        self.assertEqual([w["label"] for w in result["windows"]], ["Week", "5h"])
        self.assertEqual(result["windows"][1]["remaining_percent"], 50.0)
        self.assertEqual(result["windows"][1]["duration_minutes"], 300)
        self.assertGreater(result["windows"][1]["resets_at"], NOW)
        self.assertEqual(result["model_limits"], [])

    def test_missing_payload_is_unavailable(self) -> None:
        result = normalize_antigravity_result({}, NOW)

        self.assertEqual(result["id"], "antigravity")
        self.assertEqual(result["status"], "unavailable")
        self.assertEqual(result["windows"], [])


if __name__ == "__main__":
    unittest.main()
