"""A sliding door's timbers with their grooves cut in them: the sill under it (敷居) and the head over it (鴨居), for every wooden sliding door of
the shop's.

(Item 2018, the owner's 「目前的拉門滑軌不太像」, with a photo of a real head from under: one piece of the frame's own wood, parallel grooves cut
down its length, a thin ridge left between them, the door's top standing in its groove; what ours ran on was a strip with a brass line, broken
off at its end.) Real grooves, in the outline; how dark it gets down in them, their worn edges and the run the door polishes are in the picture.

- `rail_sheet(plain, rail)`: the picture. Its left half the wood as given (across it u, its grain up v), its right half the timbers' wood (`rail`;
  else the same) in strips, one for each kind of face a groove has (STRIPS), so the timbers, the posts and all are one material.
- `section(...)`: a timber's outline from its front, over its grooved face, to its back.
- `timber(bm, uvl, ...)`: that outline run along a length.
"""
import numpy as np

# where each kind of face lies across the sheet (0..1); a groove's side goes from its lip (left) down to its floor (right)
STRIPS = {"lip": (0.516, 0.590), "edge": (0.602, 0.618), "side": (0.632, 0.676), "floor": (0.690, 0.800), "deepside": (0.814, 0.858), "deepfloor": (0.872, 0.985)}


def rail_sheet(plain, rail=None):
    """`plain` (N, N, 3), a wood whose grain runs up it: its left half kept, its right half the strips, of `rail` where the timbers' wood is a
    lighter one than the posts' (the same size)"""
    n, w = plain.shape[:2]
    out = plain.astype(np.float32).copy()
    u = (np.arange(w) + 0.5) / w
    half = w // 2
    # (the wood in the strips from a left half too, so the grain's of one piece)
    out[:, half:] = (plain if rail is None else rail)[:, :w - half]
    k = np.ones(w, np.float32)
    names = list(STRIPS)
    for i, name in enumerate(names):
        a, b = STRIPS[name]
        # (each strip's shade carried on to halfway to the next, so none bleeds into another as the picture's made smaller)
        lo = 0.5 if i == 0 else (STRIPS[names[i - 1]][1] + a) / 2
        hi = 1.0 if i == len(names) - 1 else (b + STRIPS[names[i + 1]][0]) / 2
        at = (u >= lo) & (u < hi)
        t = np.clip((u[at] - a) / (b - a), 0, 1)
        if name == "lip":
            k[at] = 1.14
        elif name == "edge":
            k[at] = 1.38
        elif name == "side":
            k[at] = 0.88 - 0.34 * t
        elif name == "deepside":
            k[at] = 0.78 - 0.36 * t
        else:
            # (a floor: darkest in its corners; the sill's with the door's run rubbed smooth along its middle)
            e = np.minimum(t, 1 - t)
            corner = np.clip(e / 0.3, 0, 1)
            corner = corner * corner * (3 - 2 * corner)
            k[at] = (0.50 + 0.24 * corner) if name == "floor" else (0.38 + 0.16 * corner)
            if name == "floor":
                k[at] += 0.10 * np.exp(-(((t - 0.5) / 0.16) ** 2))
    return np.clip(out * k[None, :, None], 0, 1)


def section(front, back, grooves, face, floor, far, c=0.0012, bevel=0.0025, deep=False, whole=False, skin="plain"):
    """a timber's outline, across it from `front` to `back`: [(point, point, kind)], a point (across, up). `face` the height of its grooved face,
    `floor` its grooves', `far` its other side's; `grooves` [(from, to)] from the front one on; `c` how much its edges are taken off, `bevel` its
    front one; `deep` the head's darker grooves; `whole` its other side made too (the head's top; the sill's foot lies on the floor);
    `skin` its outer faces' kind: "lip" where the timbers' wood isn't the posts'"""
    s = 1 if back > front else -1
    up = 1 if face > far else -1
    d = "deep" if deep else ""
    out, at = [], (front, far)

    def go(p, kind):
        nonlocal at
        out.append((at, p, kind))
        at = p

    go((front, face - up * bevel), skin)
    go((front + s * bevel, face), "edge")
    for a, b in grooves:
        go((a - s * c, face), "lip")
        go((a, face - up * c), "edge")
        go((a, floor), d + "side")
        go((b, floor), d + "floor")
        go((b, face - up * c), d + "side<")
        go((b + s * c, face), "edge")
    go((back, face), "lip")
    go((back, far), skin)
    if whole:
        go((front, far), skin)
    return out


def timber(bm, uvl, outline, l0, l1, put, tile=0.4, off=0.07, caps=(False, False)):
    """the outline run from `l0` to `l1` along: `put(across, up, along)` gives a point's place. A face each; its grain along it (v), across it its
    strip of the sheet (or, plain, the wood's own at its size, `off` along in it). `caps`: its two ends closed (seen), a face to each part between
    the grooves and one under each. Returns its faces, turned outward"""
    faces = []
    # (which side of the outline is out: it goes from the front round to the back)
    turn = (1 if outline[-1][1][0] > outline[0][0][0] or outline[-2][1][0] > outline[0][0][0] else -1) * (1 if outline[0][1][1] > outline[0][0][1] else -1)

    def facing(f, p, q):
        f.normal_update()
        if f.normal.dot(q - p) < 0:
            f.normal_flip()
    n = len(outline)
    lo = [[bm.verts.new(put(*seg[0], l)) for seg in outline] + ([] if outline[-1][1] == outline[0][0] else [bm.verts.new(put(*outline[-1][1], l))]) for l in (l0, l1)]
    m = len(lo[0])
    for i, (p, q, kind) in enumerate(outline):
        size = ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2) ** 0.5
        if kind == "plain":
            u0, u1 = off, off + size / tile
        else:
            u0, u1 = STRIPS[kind.rstrip("<")]
            if kind.endswith("<"):
                u0, u1 = u1, u0
        f = bm.faces.new([lo[0][i], lo[0][(i + 1) % m], lo[1][(i + 1) % m], lo[1][i]])
        for lp, uv in zip(f.loops, ((u0, l0 / tile), (u1, l0 / tile), (u1, l1 / tile), (u0, l1 / tile))):
            lp[uvl].uv = uv
        facing(f, put(*p, l0), put(p[0] - (q[1] - p[1]) * turn, p[1] + (q[0] - p[0]) * turn, l0))
        faces.append(f)
    for e in (0, 1):
        if not caps[e]:
            continue
        pts = [seg[0] for seg in outline] + ([outline[-1][1]] if m > n else [])
        far = pts[0][1]
        # (each run of the outline between two groove floors, and each floor's own)
        cells, run = [], [0]
        for i, (p, q, kind) in enumerate(outline):
            if (i + 1) % m == 0:
                break
            if kind.endswith("floor"):
                cells += [run, [i, i + 1]]
                run = [i + 1]
            else:
                run.append(i + 1)
        cells.append(run)
        for cell in cells:
            a0, a1 = pts[cell[0]][0], pts[cell[-1]][0]
            # (a part between the grooves straight down its sides past their floors: a corner there would lie in the middle of its edge)
            if len(cell) > 2:
                cell = [i for i in cell if not (0 < i < m - 1 and "floor" in (outline[i][2] + outline[i - 1][2]))]
            ring = [lo[e][i] for i in cell]
            for a in (a1, a0):
                if not any(abs(pts[i][0] - a) < 1e-9 and abs(pts[i][1] - far) < 1e-9 for i in cell):
                    ring.append(bm.verts.new(put(a, far, (l0, l1)[e])))
            f = bm.faces.new(ring)
            for lp in f.loops:
                lp[uvl].uv = (off + 0.02 if outline[0][2] == "plain" else sum(STRIPS["lip"]) / 2, 0.1)
            facing(f, put(*pts[0], (l1, l0)[e]), put(*pts[0], (l0, l1)[e]))
            faces.append(f)
    return faces
