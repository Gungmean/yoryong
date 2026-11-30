"""Bake four pixel-art effect sequences for each scholar's ultimate."""

from math import cos, pi, sin
from random import Random

from PIL import Image, ImageDraw

from bake_battle_sprites import OUT, WARD_PALETTES, shard


WIDTH, HEIGHT, X, Y = 160, 128, 80, 94
FRAMES = 8


def spark(pen, x, y, size, light, tip):
    pen.polygon([(x-size*2,y), (x-1,y-1), (x,y-size), (x+1,y-1),
                 (x+size*2,y), (x+1,y+1), (x,y+size), (x-1,y+1)], fill=light)
    pen.point((round(x),round(y)), fill=tip)


def marks(pen, x, y, size, palette, kind, pose):
    dark, medium, light, tip = palette
    if kind in (3, 6, 7):
        shard(pen, x, y, size, palette, -1 if pose % 2 else 1)
    elif kind in (4, 5):
        opening = 1.15 + (pose % 3) * .33
        pen.polygon([(x,y+size),(x-size,y-1),(x-size,y-size*opening),(x,y-1),
                     (x+size,y-size*opening),(x+size,y-2),(x,y+size)], fill=medium)
        pen.line([(x-size,y-size*opening),(x,y+size-1),(x+size,y-size*opening)], fill=light, width=1)
        pen.point((round(x),round(y)), fill=tip)
    elif kind in (1, 2):
        pen.arc((x-size,y-size,x+size,y+size), 30+pose*27, 288+pose*27, fill=light, width=2)
        pen.line([(x,y),(x+size-1,y-size*.62)], fill=tip)
    else:
        pen.polygon([(x-size,y+size*.44),(x-size*.74,y-size*.22),(x+size,y-size),
                     (x+size*.25,y+size*.64),(x-2,y+size)], fill=dark)
        pen.polygon([(x-size*.68,y+size*.5),(x+size*.74,y-size*.73),(x+size*.12,y+size*.36)], fill=light)
        pen.point((round(x),round(y)), fill=tip)


def arrival(pen, frame, palette, kind):
    dark, medium, light, tip = palette
    t = frame / 7
    extent = (18, 32, 45, 51, 54, 57, 59, 61)[frame]
    pen.ellipse((X-extent,Y-14,X+extent,Y+9), outline=dark, width=4)
    pen.ellipse((X-extent,Y-13,X+extent,Y+7), outline=light, width=2)
    for i in range(12):
        a = i * pi / 6 + frame * .19
        x, y = X + (extent - 7) * cos(a), Y - 2 + 8 * sin(a)
        if i % 3 != 0:
            pen.line([(x,y),(x+6*cos(a),y+3*sin(a))], fill=tip if i % 4 == 0 else medium, width=2)
        else:
            spark(pen, x, y, 3, light, tip)
    for side in (-1,1):
        a = (1 - t) * 20 + 14
        x = X + side * extent * .77
        pen.polygon([(x-4,Y-1),(x-3,Y-a*.43),(x+side*4,Y-a),(x+4,Y-a*.32),(x+6,Y-1)], fill=medium)
        pen.line([(x,Y-3),(x,Y-a*.42),(x+side*4,Y-a)],fill=light,width=2)
    for i in range(13):
        x = X + ((i*31 + frame*4) % (extent*2)) - extent
        y = Y - 10 - (i*19 + frame*9) % 75
        marks(pen, x, y, 2+i%4, palette, kind, frame+i)


def flight(pen, frame, palette, kind):
    dark, medium, light, tip = palette
    # The leading tip stays on the pivot while longer bands peel away behind it.
    for i in range(5):
        side = -1 if i % 2 else 1
        reach = 34 + (i * 17 + frame * 5) % 37
        wave = (7 + i * 4) * side
        kink = sin(frame * .7 + i) * 5
        pen.polygon([(X-reach,Y+wave+kink), (X-reach*.48,Y+wave*.42-4),
                     (X+13,Y-2), (X-reach*.30,Y+wave*.33+3), (X-reach*.80,Y+wave+kink+4)], fill=dark)
        pen.line([(X-reach,Y+wave+kink),(X-reach*.66,Y+wave*.72),(X-reach*.35,Y+wave*.2+2),(X+9,Y)],
                 fill=light if i % 3 else medium, width=2)
    pen.line([(X-31,Y+2),(X-5,Y),(X+14,Y)],fill=tip,width=2)
    spark(pen, X+12, Y, 5+frame%3, light, tip)
    for i in range(12):
        x = X-11-(i*13+frame*7)%57
        y = Y + (i*19+frame*3)%59-29
        marks(pen,x,y,2+i%3,palette,kind,frame+i)


def floor_wave(pen, frame, palette, kind):
    dark, medium, light, tip = palette
    reach = (18,31,44,54,63,68,71,73)[frame]
    for side in (-1,1):
        edge = X+side*reach
        trail = X+side*max(4,reach-30)
        pen.polygon([(X,Y),(trail,Y-6),(edge-side*7,Y-13),(edge,Y-5),
                     (edge-side*9,Y+3),(trail,Y+7)],fill=dark)
        pen.line([(trail,Y+1),(edge-side*17,Y-3),(edge-side*8,Y-9),(edge,Y-5)],fill=light,width=3)
        pen.line([(edge-side*24,Y+8),(edge-side*9,Y+6),(edge-side*1,Y-2)],fill=medium,width=2)
        pen.line([(edge-side*13,Y-8),(edge-side*7,Y-10),(edge-side*1,Y-5)],fill=tip,width=1)
        for i in range(8):
            x = X+side*max(2,reach-3-(i*13+frame*2)%47)
            y = Y-7-(i*27+frame*7)%34
            marks(pen,x,y,2+i%3,palette,kind,frame+i)


def shatter(pen, frame, palette, kind):
    dark, medium, light, tip = palette
    t = frame / 7
    rx = 20 + 45 * (1 - (1-t)**2)
    ry = 27 + 55 * (1 - (1-t)**2)
    origin = Y - 27
    rng = Random(952 + kind * 13)
    for i in range(16):
        angle = i * pi / 8 + rng.uniform(-.115,.115)
        dx, dy = cos(angle), sin(angle)
        outer_y = origin + dy * ry * .70
        outer = (X+dx*rx, outer_y)
        knee = (X+dx*rx*.67-dy*(4+i%4), origin+dy*ry*.47+dx*4)
        inner = (X+dx*rx*(.29+t*.27), origin+dy*ry*(.23+t*.24))
        pen.line([inner,knee,outer], fill=dark, width=4)
        pen.line([inner,knee,outer], fill=light if i%3 else medium, width=2)
        if frame < 5:
            pen.line([knee,outer],fill=tip,width=1)
        marks(pen,*outer,2+i%4,palette,kind,frame+i)
    if frame < 3:
        size = (18,24,12)[frame]
        spark(pen, X, origin, size, light, tip)
        pen.line([(X-12,origin+4),(X+5,origin+1),(X+7,origin-8)], fill=tip, width=2)


def bake():
    sequences = (arrival, flight, floor_wave, shatter)
    atlas = Image.new("RGBA", (WIDTH * FRAMES, HEIGHT * len(sequences) * len(WARD_PALETTES)))
    for kind, palette in enumerate(WARD_PALETTES):
        for row, sequence in enumerate(sequences):
            for frame in range(FRAMES):
                image = Image.new("RGBA", (WIDTH, HEIGHT))
                sequence(ImageDraw.Draw(image), frame, palette, kind)
                left, top, right, bottom = image.getbbox()
                assert 0 < left < right < WIDTH and 0 < top < bottom < HEIGHT, (kind, row, frame, image.getbbox())
                atlas.paste(image, (frame * WIDTH, (kind * len(sequences) + row) * HEIGHT))
    atlas.save(OUT / "ward-cinematic.webp", lossless=True, method=6)


if __name__ == "__main__":
    bake()
