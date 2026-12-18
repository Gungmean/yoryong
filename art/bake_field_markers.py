"""Bake the floor, instrument and trajectory markings at their native pixel grid."""

from pathlib import Path

from PIL import Image, ImageColor, ImageDraw


CELL = 32
# Dark recess, material, worn paint, illuminated edge.
PALETTES = [
    ("#36283a", "#905451", "#e29471", "#ffdaa3"),  # Impact
    ("#253649", "#4f7e92", "#84bcc6", "#d2f5ee"),  # Water/physics
    ("#2b3d38", "#667e4c", "#b3bb73", "#ecedb1"),  # Plants
    ("#372e48", "#756184", "#b8a0cd", "#f4d5ff"),  # Chemistry/roof
    ("#473a36", "#9c7450", "#d8a678", "#ffdfaa"),  # Earth/optics
    ("#343642", "#716979", "#bfb4a5", "#fff0ce"),  # Reference
    ("#223945", "#46796e", "#8bc7a5", "#dff7c8"),  # Safe
]


def translucent(color, alpha):
    return (*ImageColor.getrgb(color), alpha)


def paint(column, colors):
    shadow, base, edge, light = colors
    tile = Image.new("RGBA", (CELL, CELL))
    pen = ImageDraw.Draw(tile)
    rect, poly, line = pen.rectangle, pen.polygon, pen.line
    if column == 0:  # Tileable floor inlay with diagonal facets.
        rect((0, 12, 31, 21), translucent(shadow, 202))
        rect((0, 13, 31, 14), base)
        rect((0, 19, 31, 19), translucent(edge, 186))
        rect((0, 20, 31, 20), base)
        for x in (2, 10, 18, 26):
            poly([(x, 16), (x+4, 16), (x+2, 18), (x-1, 18)], translucent(base, 190))
            line([(x+1, 16), (x+3, 16)], edge)
    elif column == 1:  # Brass end pin. Mirror for the far edge.
        poly([(0, 14), (4, 10), (12, 10), (15, 13), (15, 20), (12, 24), (2, 24), (0, 22)], shadow)
        poly([(1, 15), (5, 11), (11, 11), (14, 14), (14, 20), (11, 22), (2, 22), (1, 21)], base)
        line([(2, 15), (5, 12), (10, 12), (13, 15)], light)
        line([(3, 21), (11, 21)], edge)
        rect((5, 15, 9, 18), shadow)
        rect((6, 15, 8, 16), light)
    elif column == 2:  # Small dash following a trajectory.
        poly([(5, 16), (9, 12), (23, 12), (27, 15), (23, 19), (9, 19)], translucent(shadow, 235))
        rect((9, 13, 23, 17), edge)
        rect((11, 14, 21, 16), light)
    elif column == 3:  # Direction arrow stamped into a runway.
        poly([(5, 7), (13, 7), (24, 15), (24, 17), (13, 25), (5, 25), (15, 16)], translucent(shadow, 222))
        poly([(7, 8), (12, 8), (23, 16), (12, 24), (7, 24), (17, 16)], base)
        line([(9, 9), (12, 9), (21, 16), (12, 23), (9, 23)], edge, width=2)
        line([(16, 12), (20, 15)], light)
    elif column == 4:  # Upper edge pin, toward the middle of the danger zone.
        poly([(0, 7), (5, 2), (25, 2), (28, 5), (25, 9), (9, 9), (7, 12), (7, 25), (3, 28), (0, 25)], shadow)
        line([(2, 24), (2, 8), (6, 4), (24, 4)], base, width=3)
        line([(3, 15), (3, 8), (6, 5), (22, 5)], edge, width=2)
        line([(7, 5), (16, 5)], light)
    elif column == 5:  # Tileable liquid fill with a broken reflection.
        rect((0, 11, 31, 24), translucent(shadow, 208))
        rect((0, 11, 31, 12), translucent(edge, 184))
        for x, y, width in ((1, 13, 10), (15, 14, 14), (5, 17, 15), (24, 20, 7), (2, 21, 10)):
            line([(x, y), (x+width, y)], translucent(base, 220), width=2)
        line([(4, 13), (11, 13)], edge)
        line([(18, 15), (25, 15)], translucent(light, 150))
    elif column == 6:  # Recessed instrument plaque.
        poly([(0, 4), (4, 0), (27, 0), (31, 4), (31, 26), (26, 31), (4, 31), (0, 27)], translucent(shadow, 239))
        line([(2, 5), (5, 2), (26, 2), (29, 5)], base)
        line([(2, 27), (5, 29), (25, 29), (29, 25)], base)
        line([(4, 28), (15, 28)], edge)
        rect((26, 4, 27, 5), light)
    else:  # Side-view lab lamp, warm cast brass and a hood.
        rect((14, 0, 17, 12), shadow)
        rect((15, 0, 16, 10), base)
        poly([(7, 11), (24, 11), (29, 18), (29, 21), (3, 21), (3, 18)], shadow)
        poly([(8, 12), (23, 12), (27, 18), (5, 18)], base)
        line([(9, 13), (22, 13)], edge)
        rect((6, 19, 25, 20), edge)
        rect((10, 20, 21, 21), light)
    return tile


def classroom_instruments():
    art = Image.new("RGBA", (272, 80))
    pen = ImageDraw.Draw(art)
    rect, poly, line = pen.rectangle, pen.polygon, pen.line
    # Apple with two cluster shades and a warm window highlight.
    poly([(1, 7), (4, 4), (8, 5), (12, 4), (15, 6), (16, 10), (12, 15), (8, 14), (5, 15), (1, 12)], "#623339")
    poly([(2, 7), (5, 5), (9, 6), (13, 5), (15, 8), (13, 12), (9, 13), (4, 12)], "#ad4940")
    poly([(3, 7), (6, 6), (9, 7), (8, 10), (4, 10)], "#d97a54")
    rect((4, 7, 6, 8), "#f1a970")
    line([(8, 6), (8, 2)], "#685240", width=2)
    poly([(8, 4), (10, 1), (14, 1), (12, 4)], "#789365")
    # Hanging counterweight and its rim.
    poly([(20, 5), (23, 2), (31, 2), (34, 5), (33, 14), (21, 14)], "#49483e")
    rect((22, 6, 32, 12), "#82745d")
    rect((23, 6, 24, 11), "#aa936d")
    rect((23, 5, 31, 5), "#d9bc8a")
    rect((25, 2, 28, 4), "#b8a17e")
    # Mirror inserts for the three available orientations.
    for i, tilt in enumerate((-11, 5, 12)):
        x, y = 50 + i * 26, 16
        line([(x-8, y+tilt), (x+8, y-tilt)], "#3b4140", width=7)
        line([(x-7, y+tilt), (x+7, y-tilt)], "#8e8b70", width=5)
        line([(x-7, y+tilt-1), (x+7, y-tilt-1)], "#c2d7c5", width=2)
        rect((x-9, y+tilt-2, x-7, y+tilt), "#e2d6af")
        rect((x+7, y-tilt-2, x+9, y-tilt), "#e2d6af")
    # Two painted relief inserts at the same world scale as the moving map frame.
    shapes = [
        [(-33, 3), (-13, -1), (-3, 6), (6, 3), (20, 9), (27, 17), (31, 23), (25, 29),
         (18, 35), (13, 45), (7, 48), (3, 60), (-6, 53), (-10, 35), (-18, 31), (-29, 16)],
        [(-34, -1), (-12, -6), (10, -4), (19, 4), (34, 14), (15, 32), (8, 52), (2, 57),
         (-10, 49), (-15, 36), (-22, 31), (-34, 29), (-33, 23), (-39, 17), (-38, 8)],
    ]
    for (origin, points, shade, base, ridge) in [
        ((153, 12), shapes[0], "#796846", "#b58e5a", "#d5b57b"),
        ((230, 13), shapes[1], "#79734e", "#a49d68", "#d4c28a"),
    ]:
        tx, ty = origin
        outline = [(tx + x, ty + y) for x, y in points]
        poly(outline, base)
        layer = Image.new("RGBA", art.size)
        relief = ImageDraw.Draw(layer)
        for i, (x, y) in enumerate(outline[:12]):
            relief.polygon([(x-4, y), (x-2, y-5), (x+6, y-7), (x+2, y+5)], shade if i % 3 == 0 else ridge)
        mask = Image.new("L", art.size)
        ImageDraw.Draw(mask).polygon(outline, 255)
        art.paste(layer, mask=Image.composite(layer.getchannel("A"), Image.new("L", art.size), mask))
        line(outline + outline[:1], shade, width=1)
    return art


if __name__ == "__main__":
    atlas = Image.new("RGBA", (8 * CELL, len(PALETTES) * CELL))
    for row, colors in enumerate(PALETTES):
        for column in range(8):
            atlas.paste(paint(column, colors), (column * CELL, row * CELL))
    path = Path(__file__).resolve().parents[1] / "assets/combat/field-markers.webp"
    atlas.save(path, lossless=True, method=6)
    classroom_instruments().save(path.with_name("field-instruments.webp"), lossless=True, method=6)
