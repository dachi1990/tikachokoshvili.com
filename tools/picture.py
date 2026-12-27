"""Prepares a photo, render or drawing for the site.

    python3 tools/picture.py <file> <name>

<name> is <project id>-<what it shows>, such as lisi-kitchen. Drawings (plans, sections) begin with "draw-", such as
draw-lisi-plan. A name that exists already gets the new picture. The script writes the sizes the site needs to
site/img/ and lists them in site/js/sizes.js. A new name still has to be put into the project and into CAPTIONS in
site/js/content.js.
"""
import io
import re
import sys

from PIL import Image, ImageCms, ImageOps

from sitedata import IMG, SIZES, read, write_sizes

LARGEST = 3200


def load(file):
    """The picture upright, in sRGB, without transparency and not larger than the site needs."""
    try:
        picture = Image.open(file)
        picture.load()
    except OSError as error:
        raise SystemExit(f'{file} cannot be opened as a picture ({error}). For HEIC photos: pip install pillow-heif, then convert to JPEG.')
    profile = picture.info.get('icc_profile')
    picture = ImageOps.exif_transpose(picture)
    if picture.mode in ('RGBA', 'LA', 'PA') or 'transparency' in picture.info:
        picture = picture.convert('RGBA')
        white = Image.new('RGBA', picture.size, 'white')
        white.alpha_composite(picture)
        picture = white.convert('RGB')
    elif profile:
        try:
            picture = ImageCms.profileToProfile(picture, ImageCms.ImageCmsProfile(io.BytesIO(profile)), ImageCms.createProfile('sRGB'), outputMode='RGB')
        except ImageCms.PyCMSError:
            pass
    picture = picture.convert('RGB')
    picture.thumbnail((LARGEST, LARGEST), Image.LANCZOS)
    return picture


def widths(name, picture):
    """The widths a browser can choose from: small, for wide pictures also a middle one, and the full one."""
    full = picture.width
    if name.startswith('draw-'):
        steps = [1100]
    elif picture.width > picture.height:
        steps = [900, 1700]
    else:
        steps = [800]
    return [step for step in steps if step < full * 0.8] + [full]


def main():
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    file, name = sys.argv[1:]
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)+', name) or name.startswith('film-') or re.search(r'-\d+$', name):
        raise SystemExit('The name needs small Latin letters with a dash, such as lisi-kitchen, and no number at the end.')
    picture = load(file)
    if picture.width < 1000:
        print(f'Note: only {picture.width} pixels wide. It will look soft on a large screen; ask for the original.')

    sizes = read(SIZES, 'IMG')
    for old in IMG.iterdir():
        if re.fullmatch(re.escape(name) + r'-\d+\.webp', old.name):
            old.unlink()
    steps = widths(name, picture)
    for width in steps:
        small = picture if width == picture.width else picture.resize((width, round(picture.height * width / picture.width)), Image.LANCZOS)
        small.save(IMG / f'{name}-{width}.webp', quality=86, method=5)
    print('replaced' if name in sizes else 'new', name, f'{picture.width} x {picture.height}', steps)
    sizes[name] = [picture.width, picture.height, steps]
    write_sizes(sizes)


main()
