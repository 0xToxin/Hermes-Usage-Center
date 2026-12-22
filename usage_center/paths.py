"""Where things live. Code is in the plugin folder; your history and settings are not,
so updating or reinstalling the plugin never touches them."""
import os
import sys
from pathlib import Path

PACKAGE = Path(__file__).resolve().parents[1]


def _home():
    # Tests set this, so they can never reach a real Hermes home.
    if os.environ.get('USAGE_CENTER_HOME'):
        return Path(os.environ['USAGE_CENTER_HOME'])
    try:
        from hermes_constants import get_default_hermes_root
        return Path(get_default_hermes_root())
    except ImportError:
        return Path(os.environ.get('HERMES_HOME') or Path.home() / '.hermes')


HOME = _home()
ROOT = HOME / 'usage-center'
DATA = ROOT / 'data'
CONFIG = ROOT / 'config'
STORE = DATA / 'usage.sqlite3'
QUOTA = DATA / 'quota'
CACHE = QUOTA / 'usage-cache.json'


def child(*args):
    """Command and environment for running one bounded step in a fresh process."""
    path = os.pathsep.join([str(PACKAGE), *(p for p in sys.path if p and p != str(PACKAGE))])
    return ([sys.executable, '-B', '-m', 'usage_center.cli', *args],
            {**os.environ, 'PYTHONPATH': path, 'HERMES_HOME': str(HOME)})
