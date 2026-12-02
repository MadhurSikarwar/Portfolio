"""
Turn a photo into the ASCII-art portrait on the wanted poster.

    python tools/ascii_portrait.py photo.png assets/img/portrait-ascii.svg [--cols 64] [--ramp classic]

Steps: crop to the poster frame's 4 : 4.4 shape, cut the subject out with a
hand-placed silhouette polygon (the background becomes blank paper), spread the
subject's tones (histogram equalisation) and sharpen, then map each cell's
brightness to a character: dark ink -> dense characters, light -> dots/spaces.
A cut-out matters: on a busy background, mid-tone skin and wall turn into the
same density of characters and the face disappears. The output is an
SVG whose lines are stretched to an exact width (textLength), so the art keeps
its shape whatever monospace font the visitor's device has.
Needs Pillow.
"""
import argparse
from xml.sax.saxutils import escape

from PIL import Image, ImageDraw, ImageFilter, ImageOps

RAMPS = {
    # light -> dark
    'simple': " .'_:-=+*#%@",
    'classic': " .'`^\",:;_-~+=<>il!?ri1tfjvcxzunoeaYUJCLQ0OZmwqpdbkhM#W8%B@",
}
FRAME = 4.4 / 4          # poster frame height / width
CHAR_ASPECT = 0.6        # monospace glyph width / line height
INK = '#2b1d12'
# SVG renderers collapse runs of ordinary spaces (xml:space is deprecated),
# which would shove each line left; non-breaking spaces always keep their width.
NBSP = ' '


def load(path, box):
    img = Image.open(path).convert('L')
    if box:
        img = img.crop(box)
    else:  # centre crop to the frame shape
        w, h = img.size
        cw = min(w, round(h / FRAME))
        ch = round(cw * FRAME)
        left, top = (w - cw) // 2, (h - ch) // 2
        img = img.crop((left, top, left + cw, top + ch))
    return img


def cut_out(img, silhouette):
    """Keep the subject inside the polygon, equalise and sharpen it, blank the rest."""
    hard = Image.new('L', img.size, 0)
    ImageDraw.Draw(hard).polygon(silhouette, fill=255)
    subject = ImageOps.equalize(img, mask=hard)
    subject = subject.filter(ImageFilter.UnsharpMask(radius=3, percent=120, threshold=2))
    soft = hard.filter(ImageFilter.GaussianBlur(2))
    return Image.composite(subject, Image.new('L', img.size, 255), soft)


def parse_points(text):
    return [tuple(int(n) for n in pt.split(',')) for pt in text.split()]


def to_ascii(img, cols, ramp, gamma):
    rows = round(cols * FRAME * CHAR_ASPECT)
    small = img.resize((cols, rows), Image.BOX)
    px = small.load()
    lines = []
    for y in range(rows):
        line = ''
        for x in range(cols):
            light = (px[x, y] / 255) ** gamma
            line += ramp[round((1 - light) * (len(ramp) - 1))]
        lines.append(line.rstrip() and line)  # keep fixed width; blank lines stay blank
    return lines


def to_svg(lines, cols, title):
    line_h = 10
    char_w = line_h * CHAR_ASPECT
    width = cols * char_w
    height = len(lines) * line_h
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width:g} {height:g}" '
        f'width="{width:g}" height="{height:g}" role="img">',
        f'<title>{escape(title)}</title>',
        f'<g fill="{INK}" font-family="\'Courier New\', Courier, ui-monospace, monospace" '
        f'font-size="{line_h}" font-weight="700">',
    ]
    for i, line in enumerate(lines):
        if not line.strip():
            continue
        out.append(
            f'<text x="0" y="{(i + 0.8) * line_h:g}" textLength="{width:g}" '
            f'lengthAdjust="spacingAndGlyphs">{escape(line).replace(" ", NBSP)}</text>'
        )
    out += ['</g>', '</svg>', '']
    return '\n'.join(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('photo')
    ap.add_argument('out')
    ap.add_argument('--cols', type=int, default=64)
    ap.add_argument('--ramp', choices=RAMPS, default='classic')
    ap.add_argument('--gamma', type=float, default=1.3, help='above 1 darkens mid-tones (more ink)')
    ap.add_argument('--box', type=int, nargs=4, help='crop box: left top right bottom')
    ap.add_argument('--silhouette', help='subject outline in crop pixels: "x,y x,y ..."')
    ap.add_argument('--title', default='ASCII-art portrait')
    a = ap.parse_args()

    img = load(a.photo, a.box)
    if a.silhouette:
        img = cut_out(img, parse_points(a.silhouette))
    lines = to_ascii(img, a.cols, RAMPS[a.ramp], a.gamma)
    with open(a.out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(to_svg(lines, a.cols, a.title))
    print('\n'.join(lines))


if __name__ == '__main__':
    main()
