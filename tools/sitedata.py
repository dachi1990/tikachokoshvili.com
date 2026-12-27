"""What the picture tools share: where things are, and the words and sizes of the site as Python data."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
IMG = SITE / 'img'
SIZES = SITE / 'js/sizes.js'
CONTENT = SITE / 'js/content.js'

READ = "const fs=require('fs'),vm=require('vm');console.log(JSON.stringify(vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8')+';'+process.argv[2])))"


def read(file, name):
    """The value of a constant in one of the site's data files."""
    done = subprocess.run(['node', '-e', READ, str(file), name], capture_output=True, text=True, check=True)
    return json.loads(done.stdout)


def write_sizes(sizes):
    """Puts the list of picture sizes back into sizes.js and leaves the rest of the file alone."""
    text = SIZES.read_text(encoding='utf8')
    line = 'const IMG=' + json.dumps(sizes, separators=(',', ':'), ensure_ascii=False) + ';'
    text, count = re.subn(r'^const IMG=.*;$', lambda _: line, text, count=1, flags=re.M)
    if not count:
        raise SystemExit('site/js/sizes.js has no line that begins with "const IMG="')
    SIZES.write_text(text, encoding='utf8')
