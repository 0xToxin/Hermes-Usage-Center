"""Everything here runs on an invented Hermes home in a temporary folder."""
import os
import sys
import tempfile
import time
from pathlib import Path

HOME = Path(tempfile.mkdtemp(prefix='usage-center-test-')).resolve()
os.environ['HERMES_HOME'] = os.environ['USAGE_CENTER_HOME'] = str(HOME)
os.environ['TZ'] = 'America/New_York'
time.tzset()
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
