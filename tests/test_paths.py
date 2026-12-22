import unittest

from tests import HOME
from usage_center import paths


class Paths(unittest.TestCase):
    def test_tests_never_use_a_real_home(self):
        self.assertEqual(paths.HOME, HOME)
        self.assertEqual(paths.child('x')[1]['USAGE_CENTER_HOME'], str(HOME))
