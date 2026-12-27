"""Makes everything that shows the first picture of each project.

    python3 tools/covers.py

Run it when the first picture of a project has changed, or when a project was added, removed or moved. It writes
site/img/ring.webp and ring-s.webp (the covers on the ring, in the order of the projects) and the share pictures
hosting/files/share/<project id>.jpg, 1200 x 630. home.jpg and home-ka.jpg show the first screen and stay as they are.
"""
import math

from PIL import Image

from sitedata import CONTENT, IMG, ROOT, SIZES, read

COLUMNS, TILE = 4, (1024, 640)
SHARE = (1200, 630)

sizes = read(SIZES, 'IMG')
projects = read(CONTENT, 'PROJECTS')
folder = ROOT / 'hosting/files/share'
# Four in a row, as many rows as it takes. site/js/world.js counts the rows in the same way.
sheet = Image.new('RGB', (COLUMNS * TILE[0], math.ceil(len(projects) / COLUMNS) * TILE[1]))

for place, project in enumerate(projects):
    cover = project['pics'][0]
    with Image.open(IMG / f'{cover}-{max(sizes[cover][2])}.webp') as file:
        picture = file.convert('RGB')
    sheet.paste(picture.resize(TILE, Image.LANCZOS), (place % COLUMNS * TILE[0], place // COLUMNS * TILE[1]))

    scale = max(SHARE[0] / picture.width, SHARE[1] / picture.height)
    width, height = min(picture.width, SHARE[0] / scale), min(picture.height, SHARE[1] / scale)
    left, top = (picture.width - width) * project['pos'][2], (picture.height - height) * project['pos'][3]
    picture.resize(SHARE, Image.LANCZOS, box=(left, top, left + width, top + height)).save(folder / f"{project['id']}.jpg", quality=84, progressive=True)

sheet.save(IMG / 'ring.webp', quality=82, method=5)
sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(IMG / 'ring-s.webp', quality=80, method=5)

known = {project['id'] for project in projects} | {'home', 'home-ka'}
for file in folder.glob('*.jpg'):
    if file.stem not in known:
        file.unlink()
print(len(projects), 'covers')
