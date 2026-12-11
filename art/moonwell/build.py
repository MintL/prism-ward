"""Blender 5.2 background builder. Run from the repository root, never in a working scene."""

import json
import random
import runpy
import sys
from collections import defaultdict
from itertools import chain, pairwise
from math import atan2, cos, pi, radians, sin, tau
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Vector

assert bpy.app.background, "Use a fresh background process"
bpy.ops.wm.read_factory_settings(use_empty=True)
base = Path(__file__).resolve().parent
args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
spin_frames = 12 * 24
library = bpy.context.scene
library.name = "01 • Moonwell | Library"
bpy.context.preferences.filepaths.save_version = 0
rng = random.Random(742)
rnd = rng.uniform
V = Vector
Z = V((0, 0, 1))
mats, sources, roots, tracks = {}, {}, {}, defaultdict(list)
geo = []
names = dict(
    zip(
        [f"{letter}{i}" for letter in "ABCDEFG" for i in range(1, 7)],
        [
            "Sunstone",
            "Weathered",
            "Waymark",
            "Edge",
            "Corner",
            "Socket",
            "Arch",
            "Pier",
            "HalfSpan",
            "Bracket",
            "Wall",
            "EndPost",
            "Intake",
            "Core",
            "Runestone",
            "Arcade",
            "Column",
            "Spring",
            "Bank",
            "Headland",
            "Cliff",
            "Pool",
            "Fall",
            "Splash",
            "Moss",
            "Ivy",
            "Grass",
            "Daisies",
            "Lupines",
            "Scree",
            "Fire",
            "Water",
            "Earth",
            "Ice",
            "Lightning",
            "Light",
            "Clay",
            "Golem",
            "Runner",
            "Shieldbearer",
            "Splitter",
            "Wraith",
        ],
    )
)


def linear(h):
    return tuple(((int(h[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)) + (1.0,)


def material(key, color, tex=None, metal=0, rough=0.72, glow=0, alpha=1):
    m = mats[key] = bpy.data.materials.new("MW_" + key)
    m.use_nodes = True
    m.use_backface_culling = key not in ("Silk", "Foam")
    m.diffuse_color = linear(color)
    tree = m.node_tree
    p = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = linear(color)
    p.inputs["Metallic"].default_value = metal
    p.inputs["Roughness"].default_value = rough
    if glow:
        p.inputs["Emission Color"].default_value = linear(color)
        p.inputs["Emission Strength"].default_value = glow
    if alpha < 1:
        p.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
        m.use_backface_culling = True
    if tex:
        t = tree.nodes.new("ShaderNodeTexImage")
        t.location = (-590, 260)
        t.image = bpy.data.images.load(str(base / "textures" / (tex + ".jpg")), check_existing=True)
        tree.links.new(t.outputs["Color"], p.inputs["Base Color"])
        if tex == "portal":
            tree.links.new(t.outputs["Color"], p.inputs["Emission Color"])
    if key == "Paint":
        t = tree.nodes.new("ShaderNodeVertexColor")
        t.layer_name = "Pigment"
        t.location = (-520, 270)
        tree.links.new(t.outputs["Color"], p.inputs["Base Color"])
    return m


material("Paint", "ffffff")
material("Sunstone", "edd0af", "limestone")
material("Slate", "7d8ba6", "slate")
material("Lake", "006ac9", "pool", rough=0.43, glow=0.14)
material("Silk", "58cbff", "cascade", rough=0.4, glow=0.42)
material("Brass", "f6b54d", metal=0.52, rough=0.3)
material("Aether", "13edff", glow=3.1)
material("Foam", "ccffff", glow=0.7)
material("Veil", "00add9", "portal", glow=0.62)
material("Glass", "06c2eb", rough=0.17, glow=0.21, alpha=0.34)
material("Mist", "0fc19c", glow=0.15, alpha=0.87)
gold = "Brass"
slate = "Slate"
sand = "Sunstone"
ink = "24263d"
deep = "364361"
cyan = "Aether"
leafcolors = ["86b52b", "a6ca39", "62a539", "c7d941", "589132"]


def item(name, data=None, group=None, parent=None):
    ob = bpy.data.objects.new(name, data)
    (group or current).objects.link(ob)
    ob.parent = parent
    if data is None:
        ob.empty_display_size = 0.09
    return ob


def start(id):
    global current, root, key
    assert not geo
    key = id
    current = sources[id] = bpy.data.collections.new(id + " " + names[id])
    root = roots[id] = item(id + "_" + names[id])
    root["asset"] = id
    root["label"] = names[id]
    current.asset_mark()
    current.asset_data.description = "Moonwell / " + names[id] + " • 1 unit per tile"


def anchor(label, xyz, parent=None):
    a = item(key + "_" + label, parent=parent or root)
    a.location = xyz
    return a


def emit(verts, faces, c, bevel=0, smooth=False):
    geo.append((verts, faces, c, bevel, smooth))


def finish(label="Body", pivot=(0, 0, 0), parent=None):
    # Bevel only hard edges. Batch disconnected islands by moving part.
    verts = []
    faces = []
    keys = []
    treatments = []
    for vs, fs, c, b, s in geo:
        offset = len(verts)
        verts.extend(tuple(V(v) - V(pivot)) for v in vs)
        for j, f in enumerate(fs):
            faces.append(tuple(i + offset for i in f))
            keys.append(c[j] if isinstance(c, list) else c)
            treatments.append((b, s))
    geo.clear()
    mesh = bpy.data.meshes.new(key + "_" + label)
    mesh.from_pydata(verts, [], faces)
    palette = list(dict.fromkeys(keys))
    for f, k in zip(mesh.polygons, keys):
        f.material_index = palette.index(k)
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    batches = defaultdict(list)
    for e in bm.edges:
        b, s = treatments[e.link_faces[0].index]
        e.smooth = s or b > 0
        if b and e.is_manifold and e.calc_face_angle() > 0.38:
            batches[b].append(e)
    for b, edges in batches.items():
        bmesh.ops.bevel(
            bm,
            geom=edges,
            offset=b,
            segments=2 if key.startswith("G") else 1,
            profile=0.5,
            clamp_overlap=True,
        )
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    uv = mesh.uv_layers.new(name="Atlas")
    paint = mesh.color_attributes.new(name="Pigment", type="BYTE_COLOR", domain="CORNER")
    used = []
    for f in mesh.polygons:
        c = palette[f.material_index]
        slot = c if c in mats else "Paint"
        if slot not in used:
            used.append(slot)
            mesh.materials.append(mats[slot])
        f.material_index = used.index(slot)
        normal = f.normal
        axis = max(range(3), key=lambda j: abs(normal[j]))
        for li in f.loop_indices:
            x, y, z = mesh.vertices[mesh.loops[li].vertex_index].co
            u, v = [(y, z), (x, z), (x, y)][axis]
            if slot == "Silk":
                u, v = x, z * 0.48
            if slot == "Veil":
                u, v = x * 0.79, z * 0.58 - 0.49
            if slot == "Lake":
                u, v = x / 2, y / 2
            uv.data[li].uv = (u + 0.5, v + 0.5)
            paint.data[li].color = linear(c) if slot == "Paint" else (1, 1, 1, 1)
    ob = item(mesh.name, mesh, parent=parent or root)
    ob.location = pivot
    if batches:
        for f in mesh.polygons:
            f.use_smooth = True
        mod = ob.modifiers.new("Broad planes", "WEIGHTED_NORMAL")
        mod.weight = 65
        mod.keep_sharp = True
    return ob


def loft(rings, c, b=0, s=False):
    n = len(rings[0])
    end = (len(rings) - 1) * n
    faces = [tuple(reversed(range(n))), tuple(range(end, end + n))]
    for j in range(0, end, n):
        for i in range(n):
            a = j + i
            d = j + (i + 1) % n
            faces.append((a, d, d + n, a + n))
    emit(list(chain.from_iterable(rings)), faces, c, b, s)


def polygon(points, y, depth, c, b=0.01):
    loft([[(x, y + d, z) for x, z in points] for d in (-depth / 2, depth / 2)], c, b)


def slab(points, z, h, c, b=0.008):
    loft([[(x, y, t) for x, y in points] for t in (z - h / 2, z + h / 2)], c, b)


def box(x, y, z, w, d, h, c, b=0.018, rot=(0, 0, 0), taper=1):
    M = Euler(rot).to_matrix()
    loft(
        [
            [
                V((x, y, z)) + M @ V((i * w * r / 2, j * d * r / 2, k * h / 2))
                for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
            ]
            for k, r in [(-1, 1), (1, taper)]
        ],
        c,
        min(b, min(w, d, h) * 0.26),
    )


def lathe(x, y, z, profile, c, n=12, b=0.005, phase=0):
    loft(
        [
            [(x + r * cos(a * tau / n + phase), y + r * sin(a * tau / n + phase), z + h) for a in range(n)]
            for r, h in profile
        ],
        c,
        b,
        True,
    )


def rod(p, q, r, c, r2=None, n=7, b=0):
    a, d = V(p), V(q)
    M = Z.rotation_difference((d - a).normalized()).to_matrix()
    loft(
        [
            [v + M @ V((rad * cos(i * tau / n), rad * sin(i * tau / n), 0)) for i in range(n)]
            for v, rad in [(a, r), (d, r if r2 is None else r2)]
        ],
        c,
        b,
        True,
    )


def orb(x, y, z, w, d, h, c, n=8, steps=5, rot=(0, 0, 0), rough=0):
    M = Euler(rot).to_matrix()
    rings = []
    for j in range(steps):
        a = (j / (steps - 1) - 0.5) * 2.65
        rings.append(
            [
                V((x, y, z))
                + M @ V((w * cos(a) * cos(t), d * cos(a) * sin(t), h * sin(a))) * rnd(1 - rough, 1 + rough)
                for t in (tau * (i + 0.5 * (j % 2)) / n for i in range(n))
            ]
        )
    loft(rings, c, 0, True)


def gemline(points, r, c, close=False):
    for p, q in zip(points, points[1:] + points[: int(close)]):
        rod(p, q, r, c, n=5)


def diamond(x, y, z, w, h, c, thick=0.03):
    polygon([(x, z + h), (x + w, z), (x, z - h), (x - w, z)], y, thick, c, min(0.008, thick * 0.2))


def anim(o, attr, values, length=24):
    for j, v in enumerate(values):
        setattr(o, attr, v)
        o.keyframe_insert(data_path=attr, frame=1 + j * length / (len(values) - 1))
    tracks[o] = length
    setattr(o, attr, values[0])


def rock(x, y, z, w, d, h, c=slate):
    loft(
        [
            [
                (
                    x + w * r * cos(a) * rnd(0.84, 1.08) + off * w,
                    y + d * r * sin(a) * rnd(0.88, 1.06),
                    z + h * (t + rnd(-0.07, 0.07) if t else 0),
                )
                for a in [tau * i / 7 + 0.22 for i in range(7)]
            ]
            for t, r, off in [(0, 0.87, 0), (0.38, 1, 0), (0.85, 0.7, 0.08), (1, 0.42, 0.18)]
        ],
        c,
        0,
    )


def blade(p, tip, width, c, bend=0.05):
    a = V(p)
    d = V(tip) - a
    side = d.cross(Z)
    if side.length < 0.0001:
        side = V((1, 0, 0))
    side.normalize()
    mid = a + d * 0.46 + Z * bend
    vs = [
        a,
        mid + side * width,
        mid + Z * width * 0.48 + V((0, -width * 0.28, 0)),
        mid - side * width,
        V(tip),
        mid - Z * 0.012,
    ]
    emit(vs, [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3), (1, 0, 5), (0, 3, 5), (4, 1, 5), (3, 4, 5)], c)


def moss(x, y, z, r):
    for i in range(5 if key in ["D1", "D2", "A2"] else 9):
        a = i * 2.4
        l = r * (0.36 + 0.055 * i)
        orb(
            x + cos(a) * l * 0.72,
            y + sin(a) * l * 0.72,
            z + rnd(0, 0.07) * r,
            r * 0.55,
            r * 0.49,
            r * rnd(0.2, 0.34),
            rng.choice(leafcolors),
            6,
            3,
            rough=0.1,
        )


def daisy(x, y, z, r):
    for i in range(7):
        a = i * tau / 7
        orb(
            x + r * 0.60 * cos(a),
            y + r * 0.6 * sin(a),
            z + 0.04 * r,
            0.52 * r,
            0.26 * r,
            0.15 * r,
            "fffafa",
            5,
            3,
            (0, -0.17, a),
        )
    orb(x, y, z + 0.13 * r, r * 0.37, r * 0.37, r * 0.22, "ffad15", 6, 3)


def grass(x, y, z, r, n=10):
    for i in range(n):
        a = i * 2.4
        blade(
            (x, y, z),
            (x + cos(a) * r, y + sin(a) * r, z + r * rnd(0.25, 1.6)),
            r * rnd(0.12, 0.25),
            rng.choice(leafcolors),
            r * 0.3,
        )


def ivy(x, y, z, L):
    for j in range(3):
        startx = x + (j - 1) * L * 0.26
        last = (startx, y, z)
        for i in range([5, 9, 6][j]):
            p = (startx + 0.045 * L * sin(i * 1.9), y - 0.04 * L, z - L * (i + 1) * 0.103)
            rod(last, p, 0.011 * L, "4a7c27", n=4)
            blade(
                last,
                (p[0] + (-1) ** i * 0.115 * L, p[1] - 0.06 * L, p[2] - 0.105 * L),
                0.09 * L,
                rng.choice(leafcolors),
                0.025 * L,
            )
            last = p


def flowers(x, y, z, r):
    grass(x, y, z, r, 12)
    for i in range(5):
        a = i * 2.4
        daisy(x + cos(a) * r * 0.66, y + sin(a) * r * 0.66, z + r * rnd(0.63, 1.06), r * 0.42)


def water(x, y, z, w, d):
    box(x, y, z - 0.025, w, d, 0.05, "Lake", 0)


def fall(x, y, z, w, h):
    rings = []
    for dy, dz in [(0.22, 0), (0.05, -0.015), (-0.045, -0.1), (-0.095, -0.26), (-0.13, -0.65), (-0.18, -1)]:
        rings.append(
            [(x + w * (i / 12 - 0.5), y + dy * w + sin(i * 4) * 0.021 * w, z + h * dz) for i in range(13)]
        )
    vs = list(chain.from_iterable(rings))
    faces = [(a, a + 1, a + 14, a + 13) for j in range(5) for i in range(12) for a in [j * 13 + i]]
    emit(vs, faces, "Silk")
    for i in range(9):
        xx = x + rnd(-0.47, 0.47) * w
        rod(
            (xx, y - 0.08 * w, z - 0.09 * h),
            (xx, y - 0.19 * w, z - rnd(0.42, 0.98) * h),
            0.012 * w,
            "Foam",
            0.002 * w,
            n=4,
        )


def splash(x, y, z, w):
    for i in range(22):
        r = w * rnd(0.035, 0.145)
        orb(
            x + rnd(-0.52, 0.52) * w,
            y + rnd(-0.2, 0.2) * w,
            z + 0.2 * r,
            r,
            r * 0.75,
            r * 0.76,
            rng.choice(["Foam", "97e7fd", "e9ffff"]),
            6,
            4,
        )
    for i in range(8):
        r = w * rnd(0.012, 0.036)
        orb(
            x + rnd(-0.48, 0.48) * w,
            y + rnd(-0.21, 0.21) * w,
            z + rnd(0.08, 0.27) * w,
            r,
            r,
            r * 1.5,
            "Foam",
            5,
            3,
        )


def socket(lit=None):
    lathe(
        0,
        0,
        0,
        [(0.42, 0), (0.46, 0.045), (0.454, 0.095), (0.397, 0.207), (0.333, 0.207), (0.315, 0.142)],
        ink,
        16,
        0.009,
    )
    # Close the rim around its circumference without a disk across the seat.
    rim = [
        [(r * cos(a), r * sin(a), h) for i in range(16) for a in [tau * i / 16]]
        for r, h in [(0.399, 0.19), (0.389, 0.221), (0.338, 0.221), (0.332, 0.189)]
    ]
    emit(
        list(chain.from_iterable(rim)),
        [
            (i + j * 16, (i + 1) % 16 + j * 16, (i + 1) % 16 + ((j + 1) % 4) * 16, i + ((j + 1) % 4) * 16)
            for i in range(16)
            for j in range(4)
        ],
        gold,
        0.004,
    )
    lathe(0, 0, 0.15, [(0.32, 0), (0.32, 0.021)], "474a63", 16, 0)
    for i in range(4):
        a = i * pi / 2 + 0.24
        box(0.39 * cos(a), 0.39 * sin(a), 0.169, 0.119, 0.078, 0.115, gold, 0.013, (0, -0.34, a))
    if lit:
        lathe(0, 0, 0.175, [(0.238, 0), (0.192, 0.015)], lit, 16, 0)
    anchor("Seat", (0, 0, 0.25))
    anchor("Beam", (0, 0, 0.46))


def arch(w, h, depth, c=slate):
    # Both spans meet the same spring line. Extrude voussoirs into the bridge.
    top = -0.18

    def point(u, r):
        return (w * 0.5 * r * cos(u), top - h + 0.75 * h * r * sin(u))

    def outer(u):
        return (w * 0.5 * (1 - 2 * u / pi), top)

    for i in range(9):
        a = i * pi / 9 + 0.003
        t = (i + 1) * pi / 9 - 0.003
        polygon([point(a, 0.79), point(t, 0.79), outer(t), outer(a)], 0, depth, c, 0.005)
        for side in (-1, 1):
            polygon(
                [point(a, 0.79), point(t, 0.79), point(t, 0.995), point(a, 0.995)],
                side * depth * 0.5,
                0.07,
                c if i % 2 else "8391a9",
                0,
            )
    for s in (-1, 1):
        box(s * w * 0.444, 0, -0.18 - h + 0.025, w * 0.11, depth + 0.075, 0.065, gold, 0.009)


def build_deck():
    for idx in ["A1", "A2", "A3"]:
        start(idx)
        box(0, 0, -0.143, 0.998, 0.998, 0.09, deep, 0.012)
        box(0, 0, -0.064, 0.982, 0.982, 0.128, sand, 0.034)
        if idx == "A2":
            gemline(
                [
                    (-0.48, 0.21, 0.001),
                    (-0.32, 0.19, 0.001),
                    (-0.27, 0.077, 0.001),
                    (-0.11, 0.02, 0.001),
                    (-0.1, -0.04, 0.001),
                ],
                0.006,
                "ad8569",
            )
            moss(0.41, -0.41, 0.006, 0.078)
        if idx == "A3":
            slab(
                [(-0.16, -0.16), (-0.045, -0.16), (0.135, 0), (-0.045, 0.16), (-0.16, 0.16), (0.02, 0)],
                0.002,
                0.007,
                "b48c5e",
                0.001,
            )
        finish()
    start("A4")
    for i in [-1, 0, 1]:
        box(i / 3, 0, 0.017, 0.33, 0.105, 0.093, sand, 0.011)
    box(0, 0, -0.032, 0.094, 0.115, 0.201, gold, 0.01)
    finish()
    start("A5")
    for s in [0, 1]:
        box(
            0.22 * (1 - s),
            0.22 * s,
            0.017,
            0.33 if not s else 0.105,
            0.105 if not s else 0.33,
            0.094,
            sand,
            0.009,
        )
    box(0, 0, -0.012, 0.12, 0.12, 0.16, gold, 0.01)
    finish()
    start("A6")
    socket()
    finish()
    for k, w in [("B1", 2), ("B3", 1)]:
        start(k)
        arch(w, 0.86, 0.38)
        finish()
    start("B2")
    box(0, 0, -1.34, 0.42, 0.42, 2.01, slate, 0.028, taper=0.88)
    box(0, 0, -0.2, 0.39, 0.39, 0.4, slate, 0.022, taper=1.58)
    box(0, 0, -0.39, 0.46, 0.46, 0.088, gold, 0.013)
    for k in [-1, 1]:
        diamond(0, k * 0.278, -0.145, 0.107, 0.13, deep, 0.076)
        diamond(0, k * 0.318, -0.145, 0.073, 0.092, "59cadd", 0.02)
    finish()
    start("B4")
    box(0, 0, -0.12, 0.98, 0.98, 0.234, slate, 0.047)
    box(0, 0, -0.236, 0.85, 0.85, 0.054, gold, 0.01)
    for i in [-1, 1]:
        loft(
            [
                [
                    (x, y, z)
                    for y, z in [
                        (-0.39, -0.25),
                        (0.48, -0.25),
                        (0.48, -0.9),
                        (0.25, -0.9),
                        (0.14, -0.6),
                        (-0.11, -0.39),
                    ]
                ]
                for x in (i * 0.285 - 0.083, i * 0.285 + 0.083)
            ],
            slate,
            0.017,
        )
    finish()
    anchor("Mount", (0, 0, 0))
    start("B5")
    for row in range(2):
        for i in range(2):
            box(i - 0.5, 0, 0.113 + row * 0.226, 0.997, 0.34, 0.225, slate)
    for i in [-1, 0, 1]:
        box(i * 0.666, 0, 0.508, 0.665, 0.406, 0.115, "a5a9bd")
    finish()
    start("B6")
    box(0, 0, 0.297, 0.52, 0.52, 0.594, slate, 0.033)
    box(0, 0, 0.561, 0.566, 0.566, 0.086, gold)
    box(0, 0, 0.676, 0.576, 0.576, 0.152, "a5a9bd", 0.029, taper=0.76)
    finish()


def build_landmarks():
    start("C1")
    for i in (-1, 1):
        polygon([(i * 0.77, 0), (i * 1.35, 0), (i * 1.08, 1.76), (i * 0.67, 1.62)], 0, 0.74, slate, 0.055)
        box(i * 1.05, 0, 0.216, 0.74, 0.90, 0.44, slate, 0.055, taper=0.91)
        box(i * 1.05, 0, 0.43, 0.717, 0.87, 0.10, gold)
        box(i * 0.90, 0, 1.61, 0.62, 0.81, 0.083, gold, 0.014)
        polygon(
            [(i * 0.785, 0.02), (i * 0.58, 0.02), (i * 0.51, 1.19), (i * 0.8, 1.45)], -0.03, 0.6, deep, 0.02
        )
    polygon([(-1.26, 1.65), (1.26, 1.65), (1.21, 1.99), (0.03, 2.22), (-1.21, 1.99)], 0, 0.91, slate, 0.049)
    diamond(0, -0.48, 1.91, 0.427, 0.43, "bac0ca", 0.17)
    diamond(0, -0.58, 1.91, 0.306, 0.333, deep, 0.05)
    diamond(0, -0.612, 1.91, 0.214, 0.256, cyan, 0.025)
    diamond(0, -0.632, 1.91, 0.143, 0.163, deep, 0.021)
    for j, c in enumerate([deep, "Aether", "Veil"]):
        w = 0.81 - j * 0.113
        polygon(
            [(-w, 0.001), (w, 0.001), (w, 1.29 - j * 0.07), (0, 1.83 - j * 0.115), (-w, 1.29 - j * 0.07)],
            0.121 - j * 0.125,
            0.08,
            c,
            0.012,
        )
    moss(-0.94, -0.07, 2.068, 0.46)
    ivy(-1.07, -0.44, 2.04, 0.85)
    for x in [-1.15, -0.93, -0.7]:
        daisy(x, -0.25, 2.18, 0.096)
    grass(1.23, -0.33, 0.46, 0.175)
    for side in (-1, 1):
        polygon(
            [(side * 0.72, 0.46), (side * 0.84, 1.63), (side * 1.14, 1.63), (side * 1.22, 0.46)],
            -0.379,
            0.077,
            "627190",
            0.024,
        )
        box(side * 1.043, -0.402, 0.26, 0.56, 0.14, 0.309, slate, 0.028)
        gemline([(side * 0.569, -0.37, 0.021), (side * 0.551, -0.37, 1.173), (0, -0.37, 1.676)], 0.018, cyan)
    finish()
    start("C2")
    for j in range(3):
        box(0, 0.15 * j, 0.104 + j * 0.202, 2.96 - 0.42 * j, 1.93 - 0.3 * j, 0.207, slate, 0.037)
        for i in (-1, 1):
            box(i * (1.12 - 0.144 * j), -0.825 + 0.3 * j, 0.116 + 0.202 * j, 0.1, 0.288, 0.217, gold, 0.014)
    polygon([(-0.72, 0.6), (0.72, 0.6), (0.72, 1.51), (0, 1.98), (-0.72, 1.51)], 0.56, 0.39, ink, 0.05)
    for i in (-1, 1):
        polygon(
            [
                (i * x, z)
                for x, z in [
                    (0.37, 0.59),
                    (0.83, 0.59),
                    (0.92, 1.22),
                    (0.77, 1.91),
                    (0.35, 2.21),
                    (0.61, 1.66),
                    (0.53, 1.24),
                    (0.37, 1.05),
                ]
            ],
            0.29,
            0.68,
            slate,
            0.042,
        )
        box(i * 0.69, 0.28, 0.694, 0.57, 0.745, 0.113, gold)
        moss(i * 1.06, 0.25, 0.58, 0.34)
        daisy(i * 1.11, 0.05, 0.704, 0.11)
    jewel("Amethyst", [(0, 1.84), (0.33, 1.36), (0, 0.91), (-0.33, 1.36)], (0, 1.36), 0.235, 0.163)
    finish()
    anchor("Heart", (0, 0, 1.36))
    start("C3")
    polygon([(-0.69, 0), (0.7, 0), (0.5, 2.01), (0.09, 2.5), (-0.45, 2.07)], 0, 0.61, slate, 0.1)
    for j, c in enumerate([deep, "56bccd", deep]):
        diamond(0.025, -0.304 - j * 0.019, 1.65, 0.32 - 0.085 * j, 0.456 - 0.112 * j, c, 0.032)
    box(0.025, -0.317, 0.636, 0.055, 0.025, 1.24, "56bccd", 0.004)
    for x in [-0.53, 0.61]:
        rock(x, -0.31, 0, 0.27, 0.25, 0.4)
        moss(x, -0.32, 0.26, 0.23)
    finish()
    start("C4")
    for i in [-2, 0, 2]:
        box(i, 0, 0.83, 0.43, 0.5, 1.66, slate, 0.035, taper=0.84)
        box(i, 0, 0.14, 0.56, 0.63, 0.28, slate)
        box(i, 0, 1.646, 0.51, 0.56, 0.11, gold)
    for x in (-1, 1):
        for i in range(9):

            def arc(a, r, x=x):
                return (x + r * cos(a), 1.69 + r * sin(a))

            a = i * pi / 9
            t = a + pi / 9 - 0.009
            polygon([arc(a, 0.79), arc(t, 0.79), arc(t, 1.0), arc(a, 1.0)], 0, 0.44, slate, 0.011)
        box(x, 0, 2.733, 1.99, 0.53, 0.19, slate)
        moss(x + 0.55, 0, 2.83, 0.41)
        ivy(x + 0.46, -0.26, 2.85, 0.68)
    finish()
    start("C5")
    lathe(0, 0, 0, [(0.54, 0), (0.54, 0.18), (0.43, 0.2), (0.43, 0.31), (0.36, 0.34)], slate, 12, 0.017)
    loft(
        [
            [
                (r * cos(a), r * sin(a), z + s * cos(a) * 0.23)
                for i in range(24)
                for a, r in [(i * pi / 12, 0.318 + 0.05 * (i % 2))]
            ]
            for z, s in [(0.328, 0), (1.26, 1)]
        ],
        slate,
        0.009,
    )
    moss(-0.23, -0.04, 1.118, 0.21)
    ivy(-0.19, -0.25, 1.13, 0.49)
    finish()
    start("C6")
    box(0, 0.45, 0.75, 2.94, 0.56, 1.5, slate, 0.051)
    box(0, 0.45, 1.49, 3, 0.65, 0.16, slate, 0.035)
    box(0, 0.45, 1.365, 2.97, 0.60, 0.077, gold)
    diamond(0, 0.106, 1.39, 0.31, 0.294, slate, 0.146)
    diamond(0, 0.018, 1.39, 0.162, 0.166, deep, 0.042)
    diamond(0, -0.01, 1.39, 0.119, 0.127, slate, 0.02)
    box(0, -0.25, 0.12, 3, 1.36, 0.24, slate)
    box(0, -0.87, 0.295, 3, 0.15, 0.25, slate)
    for s in [-1, 1]:
        box(s * 1.41, -0.25, 0.31, 0.18, 1.18, 0.31, slate)
        moss(s * 1.12, 0.38, 1.58, 0.29)
    water(0, -0.31, 0.33, 2.67, 1)
    for x in [-0.84, 0, 0.84]:
        box(x, 0.02, 1.016, 0.46, 0.423, 0.271, gold, 0.025)
        box(x, -0.18, 1.016, 0.368, 0.067, 0.196, deep)
        fall(x, -0.22, 1.046, 0.28, 0.71)
        splash(x, -0.32, 0.34, 0.44)
    finish()


def build_nature():
    for id, w, d, h in [("D1", 3, 1, 1.4), ("D2", 2, 2, 1.4), ("D3", 2, 1, 2.5)]:
        start(id)
        box(0, 0.05, h * 0.48, w - 0.018, d - 0.15, h * 0.96, "647696", 0.048)
        for i in range(2 * w):
            x = -w * 0.5 + 0.25 + i * 0.5
            v = rnd(0.86, 1)
            rock(x, -d * 0.5 + 0.17, 0, 0.4, 0.32, h * v, slate if i % 2 else "798fae")
        if id != "D3":
            box(0, 0, h - 0.097, w - 0.01, d, 0.19, "71972d", 0.08)
            for i in range(w * 3):
                x = -w * 0.5 + (i + 0.5) / 3
                moss(x, -d * 0.5 + 0.09, h, 0.23)
                if i % 3 == 0:
                    grass(x, -0.12, h, 0.16)
                if i % 4 == 0:
                    daisy(x, -d * 0.5 + 0.115, h + 0.075, 0.071)
            if id == "D2":
                for i in range(4):
                    rock(0.83, i * 0.5 - 0.75, 0, 0.3, 0.38, 1.21)
                    moss(0.91, i * 0.5 - 0.75, h, 0.23)
        finish()
    start("D4")
    emit([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], "Lake")
    finish()
    start("D5")
    fall(0, 0, 0, 1, 2)
    finish()
    start("D6")
    splash(0, 0, 0, 1)
    finish()
    start("E1")
    moss(0, 0, 0, 0.42)
    finish()
    start("E2")
    ivy(0, 0, 0, 0.92)
    finish()
    start("E3")
    grass(0, 0, 0, 0.32, 13)
    finish()
    start("E4")
    flowers(0, 0, 0, 0.26)
    finish()
    start("E5")
    grass(0, 0, 0, 0.325, 14)
    for j in range(3):
        x = (j - 1) * 0.177
        h = [0.78, 0.99, 0.73][j]
        rod((x, 0, 0), (x, 0, h), 0.023, "86ad32")
        for i in range(18):
            r = 0.079 - i * 0.0024
            orb(
                x + r * 0.86 * cos(2.4 * i),
                r * 0.86 * sin(2.4 * i),
                h * (0.41 + i * 0.034),
                r,
                r,
                r * 1.33,
                ["6350ce", "9573ff", "b596ff"][i // 6],
                5,
                3,
            )
    finish()
    start("E6")
    for x, y, r in [(-0.1, 0.07, 0.39), (0.31, -0.08, 0.22), (0.12, -0.26, 0.105), (-0.4, -0.14, 0.11)]:
        rock(x, y, 0, r, r * 0.79, r * 1.56)
    finish()


def jewel(name, points, center, depth=0.194, y=0):
    # A shallow table and alternating triangular facets catch light from above.
    n = len(points)
    cx, cz = center
    rim = [V((x, y, z)) for x, z in points]
    for side in (-1, 1):
        inset = [
            V((cx + (x - cx) * 0.44, y + side * depth * (0.84 + 0.16 * (i % 2)), cz + (z - cz) * 0.44))
            for i, (x, z) in enumerate(points)
        ]
        vs = rim + inset + [V((cx, y + side * depth * 1.14, cz))]
        fs = []
        colors = []
        for i in range(n):
            j = (i + 1) % n
            fs.extend([(i, j, n + i), (n + i, j, n + j), (n + i, n + j, n * 2)])
            colors.extend([name + str(i % 3), name + str((i + 1) % 3), name + str(1 + i % 2)])
            rod(rim[i], inset[i], 0.0026, name + "Rim", n=4)
        if side == 1:
            fs = [f[::-1] for f in fs]
        emit(vs, fs, colors)
    gemline(rim, 0.0045, name + "Rim", True)


def build_towers():
    colors = {
        "Fire": ["c81209", "ff4207", "ff961b", "ffe197"],
        "Water": ["0071c6", "00bce0", "46f6ff", "daffff"],
        "Earth": ["b95909", "ed9412", "ffcd39", "ffffaa"],
        "Ice": ["438cdb", "94d8ff", "d4f7ff", "ffffff"],
        "Lightning": ["712bd2", "b650ff", "ea9bff", "f9e4ff"],
        "Light": ["ed9f35", "ffdf78", "fff4bb", "ffffff"],
        "Amethyst": ["6138b4", "ba72ff", "d999ff", "fcdfef"],
    }
    for name, palette in colors.items():
        for i, c in enumerate(palette):
            material(name + str(i) if i < 3 else name + "Rim", c, rough=0.19, glow=[0.24, 0.56, 1.04, 2.7][i])
    outlines = [
        [
            (0, 1.21),
            (0.198, 0.806),
            (0.165, 0.52),
            (0, 0.311),
            (-0.232, 0.589),
            (-0.184, 0.875),
            (-0.102, 0.749),
        ],
        [
            (0, 1.19),
            (0.204, 0.822),
            (0.239, 0.609),
            (0.161, 0.44),
            (0, 0.31),
            (-0.161, 0.44),
            (-0.239, 0.609),
            (-0.204, 0.822),
        ],
        [
            (-0.114, 1.09),
            (0.154, 1.028),
            (0.282, 0.715),
            (0.19, 0.46),
            (-0.048, 0.31),
            (-0.261, 0.547),
            (-0.256, 0.804),
        ],
        [
            (0, 1.24),
            (0.088, 0.877),
            (0.275, 1.03),
            (0.194, 0.545),
            (0, 0.326),
            (-0.227, 0.596),
            (-0.284, 0.991),
            (-0.094, 0.858),
        ],
        [(0.211, 1.216), (0.01, 0.839), (0.25, 0.859), (-0.207, 0.305), (-0.063, 0.697), (-0.263, 0.69)],
        [
            (0, 1.203),
            (0.105, 0.856),
            (0.322, 0.735),
            (0.102, 0.633),
            (0, 0.312),
            (-0.102, 0.633),
            (-0.322, 0.735),
            (-0.105, 0.856),
        ],
    ]
    for i, outline in enumerate(outlines):
        start("F" + str(i + 1))
        name = names[key]
        socket(name + "1")
        finish("Base")
        jewel(name, outline, (0, 0.716), 0.142 if i > 2 else 0.188)
        gem = finish("Jewel", (0, 0, 0.716))
        bob = [0.716, 0.757, 0.716, 0.675]
        anim(gem, "location", [(0, 0, bob[j % 4]) for j in range(25)], spin_frames)
        anim(gem, "rotation_euler", [(0, 0, 0), (0, 0, -tau)], spin_frames)
        data = gem.animation_data
        channels = data.action.layers[0].strips[0].channelbag(data.action_slot)
        for curve in channels.fcurves:
            if curve.data_path == "rotation_euler":
                for point in curve.keyframe_points:
                    point.interpolation = "LINEAR"



def face(x, y, z, r, ears=False):
    # Flared temple ridge, tapered ivory cheeks and inset dark eye sockets.
    outline = [
        (-0.51, -0.78),
        (0.51, -0.78),
        (0.83, -0.47),
        (0.96, 0.41),
        (0.56, 0.82),
        (-0.56, 0.82),
        (-0.96, 0.41),
        (-0.83, -0.47),
    ]
    loft(
        [
            [(x + i * r * sc, y + dy * r, z + j * r * sc) for i, j in outline]
            for dy, sc in [(-0.73, 0.79), (-0.48, 1), (0.26, 0.99), (0.7, 0.61)]
        ],
        "f2dfbe",
        r * 0.075,
    )
    for s in (-1, 1):
        rod((x + s * 0.79 * r, y, z), (x + s * 0.95 * r, y, z), r * 0.295, deep, n=8, b=0.004)
    for s in (-1, 1):
        box(
            x + s * 0.338 * r,
            y - 0.722 * r,
            z,
            r * 0.508,
            r * 0.145,
            r * 0.584,
            ink,
            r * 0.065,
            (0, s * -0.24, 0),
        )
        box(
            x + s * 0.318 * r,
            y - 0.807 * r,
            z - 0.01 * r,
            r * 0.23,
            r * 0.073,
            r * 0.36,
            cyan,
            r * 0.041,
            (0, s * -0.16, 0),
        )
        if ears:
            rod((x + s * 0.76 * r, y, z), (x + s * 0.985 * r, y, z), r * 0.338, gold, n=10, b=0.006)
            blade(
                (x + s * 0.49 * r, y, z + 0.51 * r),
                (x + s * 1.25 * r, y + r * 1.16, z + 1.6 * r),
                0.403 * r,
                "eee5ce",
                0.018,
            )


def puppet(id):
    start(id)
    heavy = id == "G2"
    fast = id == "G3"
    guard = id == "G4"
    w, h = {"G1": (0.284, 0.89), "G2": (0.376, 1.21), "G3": (0.16, 0.71), "G4": (0.263, 0.96)}[id]
    rig = anchor("Stride", (0, 0, 0))
    shell = "d9af84" if id == "G1" else "ddd6c9"
    orb(0, 0, h * 0.444, w * 0.872, w * 0.72, h * 0.205, ink)
    orb(0, 0, h * 0.572, w * 1.06, w * 0.871, h * 0.232, shell, 10, 6)
    lathe(0, 0, h * 0.414, [(w * 0.81, 0), (w * 0.89, 0.052)], gold, 10)
    r = 0.202 if heavy else (0.166 if fast else 0.192)
    face(0, -w * 0.44, h * 0.807, r, fast)
    if fast:
        for s in (-1, 1):
            rod((s * 0.092, -0.041, h * 0.903), (s * 0.232, 0.155, h * 1.174), 0.059, shell, 0.008, n=6)
    if not fast:
        moss(0, -0.078, h * 0.808 + r * 0.774, r * 1.23)
        for j in [-1, 1]:
            daisy(j * 0.084, -0.139, h * 0.811 + r * 1.095, 0.049)
    if not fast:
        diamond(0, -w * 0.87, h * 0.56, 0.065, 0.083, gold)
        diamond(0, -w * 0.87 - 0.021, h * 0.56, 0.033, 0.047, "59dde9")
    finish("Torso", parent=rig)
    for s, side in [(-1, "Left"), (1, "Right")]:
        x = s * w * 0.57
        rod((x, 0, h * 0.38), (x, 0, h * 0.108), 0.079, ink, n=8)
        orb(x, 0.003, h * 0.247, w * 0.425, w * 0.422, 0.11, shell)
        box(x, -0.047, 0.082, w * 0.815, 0.244, 0.16, shell, 0.04, taper=0.77)
        box(x, -0.046, 0.029, w * 0.8, 0.239, 0.052, "4b5360", 0.012)
        leg = finish(side + "Foot", (x, 0, h * 0.35), rig)
        a = 0.79 if fast else 0.565
        anim(leg, "rotation_euler", [(s * v, 0, 0) for v in [a, 0, -a, 0, a]])
        anim(
            leg,
            "location",
            [(x, 0, h * 0.35 + u) for u in [0, 0.088 if s > 0 else 0, 0, 0.091 if s < 0 else 0, 0]],
        )
        x = s * w * 1.01
        rod((x, 0, h * 0.65), (x * 1.29, -0.081, h * 0.345), w * 0.318, deep, n=8)
        orb(x, 0, h * 0.641, w * 0.565, w * 0.555, w * 0.57, shell, 8, 5, rough=0.077)
        if heavy:
            rock(x, -0.045, h * 0.532, 0.217, 0.223, 0.326, "cfcbbe")
            moss(x, 0.007, h * 0.823, 0.156)
            daisy(x, -0.034, h * 0.868, 0.049)
        glove = w * (0.64 if heavy else 0.451)
        orb(x * 1.262, -0.105, h * 0.356, glove, glove * 0.94, glove * 1.062, shell, 8, 5, rough=0.069)
        if heavy:
            for j in range(3):
                box(x * 1.262 + 0.096 * (j - 1), -0.25, h * 0.316, 0.089, 0.129, 0.15, "cdc6bb", 0.024)
        arm = finish(side + "Arm", (x, 0, h * 0.65), rig)
        if not (guard and s == 1):
            anim(arm, "rotation_euler", [(-s * v, 0, s * 0.14) for v in [a, 0, -a, 0, a]])
    if guard:
        for i, c in enumerate([gold, "377c92", deep]):
            k = 1 - i * 0.129
            polygon(
                [
                    (0.29 + x * k, 0.48 + z * k)
                    for x, z in [
                        (0, 0.46),
                        (0.313, 0.26),
                        (0.272, -0.128),
                        (0, -0.432),
                        (-0.272, -0.128),
                        (-0.313, 0.26),
                    ]
                ],
                -0.299 - i * 0.039,
                0.071,
                c,
                0.012,
            )
        diamond(0.29, -0.423, 0.495, 0.124, 0.195, cyan)
        diamond(0.29, -0.443, 0.495, 0.075, 0.113, "287f97")
        finish("Guard", parent=rig)
    anim(rig, "location", [(0, 0, t) for t in [0, 0.027, 0, 0.027, 0]])


def spirits():
    start("G5")
    rig = anchor("Stride", (0, 0, 0))
    orb(0, 0, 0.548, 0.482, 0.416, 0.461, "Glass", 8, 5)
    for i in [-1, 1]:
        gemline(
            [
                (i * 0.11, -0.16, 0.959),
                (i * 0.318, -0.21, 0.809),
                (i * 0.397, -0.215, 0.562),
                (i * 0.273, -0.216, 0.293),
            ],
            0.011,
            "62e2ee",
        )
    lathe(0, 0, 0.18, [(0.246, 0), (0.38, 0.095), (0.38, 0.137), (0.324, 0.153)], gold, 8, 0.01)
    diamond(0, -0.382, 0.3, 0.092, 0.098, deep)
    diamond(0, -0.403, 0.3, 0.061, 0.071, cyan)
    for s in [-1, 1]:
        face(s * 0.147, -0.079, 0.54, 0.145)
        orb(s * 0.14, -0.066, 0.389, 0.12, 0.105, 0.108, "efe1ca")
    finish("Shell", parent=rig)
    for i in range(4):
        a = i * pi / 2 + pi / 4
        x = 0.425 * cos(a)
        y = 0.425 * sin(a)
        rod((x * 0.65, y * 0.65, 0.288), (x, y, 0.094), 0.064, deep)
        orb(x, y, 0.084, 0.112, 0.12, 0.091, "e7dac4")
        leg = finish("Leg" + str(i), (x * 0.65, y * 0.65, 0.288), rig)
        anim(leg, "rotation_euler", [(0.39 * (-1) ** i * v, 0, 0) for v in [1, 0, -1, 0, 1]])
    anim(rig, "location", [(0, 0, v) for v in [0, 0.024, 0, 0.024, 0]])
    start("G6")
    face(0, -0.098, 0.829, 0.185, False)
    for s in (-1, 1):
        rod((s * 0.141, -0.07, 0.839), (s * 0.188, -0.07, 0.839), 0.078, gold, n=10, b=0.007)
    moss(0, -0.071, 0.976, 0.14)
    daisy(-0.067, -0.157, 1.023, 0.054)
    for i in [-1, 0, 1]:
        ring = []
        for t in range(8):
            f = t / 7
            center = V((i * 0.114 + sin(f * 6) * 0.143, 0.012 + f * 0.52, 0.83 - f * (0.768 - 0.19 * abs(i))))
            ring.append(
                [
                    center + V((cos(a), sin(a), 0)) * (0.169 * (1 - f) + 0.01)
                    for a in [j * tau / 8 for j in range(8)]
                ]
            )
        loft(ring, "Mist", s=True)
    spirit = finish("Spirit")
    anim(spirit, "location", [(0, 0, v) for v in [0, 0.078, 0, -0.05, 0]], 48)


build_deck()
build_nature()
build_towers()
build_landmarks()
for id in ["G1", "G2", "G3", "G4"]:
    puppet(id)
spirits()
assert set(sources) == set(names)
for ob, length in tracks.items():
    data = ob.animation_data
    act = data.action
    lane = data.nla_tracks.new()
    lane.name = ob.name[:2] + "_" + ("Float" if length != 24 else "Walk")
    strip = lane.strips.new(act.name, 1, act)
    data.action = None
    strip.extrapolation = "HOLD"
print("Created", len(roots), "assets")


def collection(scene, title):
    c = bpy.data.collections.new(title)
    scene.collection.children.link(c)
    return c


def instance(group, id, loc, angle=0, scale=1):
    ob = item(id + " • " + names[id], group=group)
    ob.instance_type = "COLLECTION"
    ob.instance_collection = sources[id]
    ob.location = loc
    ob.rotation_euler.z = angle
    ob.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    return ob


def setup(scene, target, offset, width=0):
    scene.world = bpy.data.worlds.new(scene.name)
    scene.world.use_nodes = True
    bg = next(n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = (0.48, 0.65, 1.0, 1)
    bg.inputs[1].default_value = 0.79
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 6 if "proof" in args else 20
    scene.cycles.max_bounces = 4
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1152 if "proof" in args else 1920
    scene.render.resolution_y = int(scene.render.resolution_x * 2 / 3)
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Very High Contrast"
    scene.render.fps = 24
    scene.frame_start = 1
    scene.frame_end = spin_frames
    lights = collection(scene, "Studio • " + scene.name[:2])
    for i, (power, color, angles) in enumerate(
        [(3.2, (1, 0.757, 0.53), (32, -31, -14)), (1.05, (0.52, 0.79, 1), (-56, 28, 40))]
    ):
        sun = bpy.data.lights.new("Sunlight", "SUN")
        sun.energy = power
        sun.angle = 0.14
        sun.color = color
        s = item("Morning" if not i else "Sky", sun, lights)
        s.rotation_euler = [radians(a) for a in angles]
        s.location = (i * 4, 5, 8)
    cam = bpy.data.cameras.new("Moonwell lens")
    obj = scene.camera = item("View • " + scene.name, cam, lights)
    obj.location = V(target) + V(offset)
    obj.rotation_euler = (-V(offset)).to_track_quat("-Z", "Y").to_euler()
    cam.lens = 37
    if width:
        cam.type = "ORTHO"
        cam.ortho_scale = width
    if scene != library:
        scene.view_layers[0].use_pass_mist = True
        mist = scene.world.mist_settings
        mist.start = 18
        mist.depth = 23
        mist.falloff = "LINEAR"
        tree = scene.compositing_node_group = bpy.data.node_groups.new("Lake haze", "CompositorNodeTree")
        tree.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        layers = tree.nodes.new("CompositorNodeRLayers")
        layers.scene = scene
        mix = tree.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.inputs[7].default_value = (0.299, 0.649, 1.0, 1.0)
        tree.links.new(layers.outputs["Mist"], mix.inputs[0])
        tree.links.new(layers.outputs["Image"], mix.inputs[6])
        glare = tree.nodes.new("CompositorNodeGlare")
        glare.inputs["Type"].default_value = "Fog Glow"
        glare.inputs["Threshold"].default_value = 1.64
        glare.inputs["Strength"].default_value = 0.56
        glare.inputs["Size"].default_value = 0.32
        tree.links.new(mix.outputs[2], glare.inputs["Image"])
        out = tree.nodes.new("NodeGroupOutput")
        tree.links.new(glare.outputs[0], out.inputs[0])
        for i, node in enumerate([layers, mix, glare, out]):
            node.location.x = i * 285
    return lights


def lamp(group, loc, color, power, r):
    l = bpy.data.lights.new("Bounce", "POINT")
    l.energy = power
    l.color = color
    l.shadow_soft_size = r
    item("Local glow", l, group).location = loc


def stage():
    setup(library, (0, 0, 0.4), (0, -22, 27), 37)
    sets = [
        collection(library, s)
        for s in [
            "A • Path",
            "B • Bridge",
            "C • Landmarks",
            "D • Water",
            "E • Garden",
            "F • Crystals",
            "G • Enemies",
        ]
    ]
    studio = collection(library, "Library • captions and ground")
    material("Board", "c0d0e0")
    material("Letter", "283c54")
    global current, key, root
    current = studio
    key = "Studio"
    root = None
    box(0, 0, -0.18, 65, 56, 0.32, "Board", 0)
    finish("Floor")
    for id, label in names.items():
        j = "ABCDEFG".index(id[0])
        i = int(id[1]) - 1
        x = (i - 2.5) * 5.75
        y = (3 - j) * 4.59
        height = {
            "A1": 0.19,
            "A2": 0.19,
            "A3": 0.19,
            "A4": 0.14,
            "A5": 0.1,
            "B1": 1.052,
            "B2": 2.35,
            "B3": 1.052,
            "B4": 0.9,
            "D5": 2,
            "D4": 0.05,
            "E2": 0.94,
        }.get(id, 0)
        instance(sets[j], id, (x, y, height), 0)
        t = bpy.data.curves.new("Caption", "FONT")
        t.body = id + "   " + label
        t.size = 0.367
        t.align_x = "CENTER"
        t.materials.append(mats["Letter"])
        item(t.body, t, studio).location = (x, y - 1.49, 0.006)


def demo(group, hit, sites):
    global current, key, root
    current = group
    key = "Demo"
    root = None
    material("Heat", "ff6904", glow=4.8) if "Heat" not in mats else None
    x, z = hit
    lathe(x, -z, 0.018, [(0.7, 0), (0.85, 0.018), (0.81, 0.032)], "Heat", 14, 0)
    for i in range(25):
        a = i * 2.4
        r = 0.826 * (i / 25) ** 0.5
        rock(x + r * cos(a), -z + r * sin(a), 0.045, 0.173, 0.172, rnd(0.091, 0.173), "332639")
    for i in range(6):
        a = i * 2.4
        rock(x + 0.84 * cos(a), -z + 0.84 * sin(a), 0.16 + 0.124 * (1 + sin(a)), 0.044, 0.05, 0.083, "4d3136")
    for (a, b), c in zip(sites, ["Fire", "Earth"]):
        p = (a, -b, 0.46)
        q = (x, -z, 0.173)
        rod(p, q, 0.05, c + "1", n=8)
        rod(V(p) + Z * 0.036, V(q) + Z * 0.036, 0.012, c + "Rim", n=8)
        lamp(group, p, (1, 0.31, 0.06), 13, 0.26)
    lamp(group, (x, -z, 0.42), (1, 0.19, 0.012), 48, 0.47)
    finish("Crossing")


def level(hairpin):
    scene = bpy.data.scenes.new("03 • Spring | Hairpin" if hairpin else "02 • Moonwell | S-bend")
    lights = setup(scene, (-0.53, 3.42, 0.22), (1.12, -14.8, 8.9))
    scene.frame_set(2)
    groups = {
        k: collection(scene, scene.name[:2] + " • " + k)
        for k in ["Deck", "Bridge", "Garden", "Water", "Monuments", "Sites", "Cast", "Demo"]
    }
    if hairpin:
        route = [(-5, -3), (4, -3), (4, 1), (-5, 1)]
        sites = [(-3, -1), (0, -4), (-2, 3), (3, 0), (6, 0), (1, 3)]
    else:
        layout = json.loads((base.parent.parent / "src/furnace-level.json").read_text())
        route = [(p["x"], p["z"]) for p in layout["route"]]
        sites = [(p["x"], p["z"]) for p in layout["sites"]]
    records = []

    def place(id, x, z, h=0, a=0, s=1, group=None):
        group = (
            group
            or {
                "A": "Deck",
                "B": "Bridge",
                "C": "Monuments",
                "D": "Water",
                "E": "Garden",
                "F": "Sites",
                "G": "Cast",
            }[id[0]]
        )
        scale = (s, s, s) if isinstance(s, (float, int)) else s
        records.append([id, *[round(v, 5) for v in (x, h, z, a, scale[0], scale[2], scale[1])]])
        return instance(groups[group], id, (x, -z, h), a, s)

    road = set()
    marks = {}
    for (x, z), (u, v) in pairwise(route):
        dx = (u > x) - (u < x)
        dz = (v > z) - (v < z)
        for j in range(abs(u - x) + abs(v - z) + 1):
            road.update((x + i, z + k) for i in (0, 1) for k in (0, 1))
            if j % 5 == 3 and abs(u - x) + abs(v - z) > 1:
                marks[x, z] = atan2(-dz, dx)
            x += dx
            z += dz
    assert not road & set(sites)
    if not hairpin:
        assert len(road) == 84 and len(sites) == 9
    dirs = [(0, 1), (1, 0), (0, -1), (-1, 0)]
    runs = defaultdict(list)
    for x, z in sorted(road):
        if (x, z) in marks:
            place("A3", x, z, 0, marks[x, z])
        else:
            place("A2" if rng.random() < 0.18 else "A1", x, z, 0, rng.randrange(4) * pi / 2)
        exposed = [
            (dx, dz) for dx, dz in dirs if (x + dx, z + dz) not in road and (x + dx, z + dz) not in sites
        ]
        if len(exposed) == 2:
            sx, sz = map(sum, zip(*exposed))
            angle = {(1, 1): pi / 2, (-1, 1): 0, (-1, -1): -pi / 2, (1, -1): pi}[sx, sz]
            place("A5", x + 0.444 * sx, z + 0.444 * sz, 0, angle, (2.43, 2.43, 0.74))
        for dx, dz in dirs:
            if (x + dx, z + dz) in road:
                continue
            if (x + dx, z + dz) not in sites and len(exposed) != 2:
                place("A4", x + dx * 0.444, z + dz * 0.444, 0, pi / 2 if dx else 0)
            runs[dx, dz, x if dx else z].append(z if dx else x)
    piers = set()
    for (dx, dz, edge), coords in runs.items():
        while coords:
            at = min(coords)
            count = 1
            while at + count in coords:
                count += 1
            while count:
                n = min(count, 2)
                for i in range(n):
                    coords.remove(at + i)

                def point(t, edge=edge, dx=dx, dz=dz):
                    return (edge + dx * 0.277, t) if dx else (t, edge + dz * 0.277)

                place("B1" if n == 2 else "B3", *point(at + (n - 1) / 2), -0.01, pi / 2 if dx else 0)
                for t in (at - 0.5, at + n - 0.5):
                    piers.add(point(t))
                if dz == 1 and rng.random() < 0.47:
                    place("E2", at, edge + 0.485, 0.03, 0, rnd(0.55, 1.05))
                at += n
                count -= n
    for x, z in sorted(piers):
        place("B2", x, z, -1.05)
    for i, (x, z) in enumerate(sites):
        neighbors = [(dx, dz) for dx, dz in dirs if (x + dx, z + dz) in road]
        assert neighbors, (x, z)
        dx, dz = neighbors[0]
        place("B4", x, z, 0, atan2(-dx, -dz))
        tower = {0: "F2", 1: "F4", 3: "F5", 5: "F6"} if hairpin else {5: "F1", 1: "F3"}
        place(tower.get(i, "A6"), x, z, group="Sites")
    gx, gz = route[0]
    cx, cz = route[-1]
    place("C1", gx, gz - 1)
    if hairpin:
        place("C2", cx - 1.466, cz + 0.5, 0, pi / 2)
    else:
        place("C2", cx + 0.5, cz - 1.48)
    lamp(lights, (gx, -gz + 0.28, 0.62), (0.02, 0.85, 1), 24, 0.56)
    lamp(
        lights,
        (cx - 1.14, -cz - 0.5, 1.21) if hairpin else (cx + 0.5, -cz + 1.04, 1.21),
        (0.68, 0.21, 1),
        41,
        0.48,
    )
    for x in range(-8, 9):
        # Recess the planted bank where a socket or the intake uses the same edge.
        cut = (x, gz - 1) in sites or abs(x - gx) <= 1
        place("B5", x, gz - 1.91 if cut else gz - 1.36, -0.31, 0, (0.5, 1.89 if cut else 4.49, 1))
        if cut:
            place("B5", x, gz - 1, -0.60, 0, (0.5, 2.38, 1))
    for x in range(-8, 9):
        if abs(x - gx) > 1 and (x, gz - 1) not in sites:
            place("E3", x + 0.27, gz - 1.42, 0.29, 0, 0.74)
            place("E1", x, gz - 1.67, 0.31, 0, 1.22)
            if x % 3 != 0:
                place("E4", x + 0.19, gz - 1.72, 0.34, 0, 0.79)
    # Continuous open lake behind the road, waterfalls below the bridge.
    for x in range(-20, 21, 8):
        for z in range(-8, 15, 8):
            place("D4", x, z, -3.04, 0, (4, 4, 1))
    for x in range(-22, 23, 2):
        if x % 8 == 0:
            for j in range(3):
                place("D4", x, gz - 5 - j * 8, -0.31, 0, (4, 4, 1))
        place("D3", x, gz - 1.65, -3.138, 0, (1, 1.57, 1.21))
        if abs(x) >= 9:
            place("D1", x, gz - 1.48, -1.47, 0, (0.672, 1.34, 1))
        if x % 4 == 0:
            place("D5", x, gz - 0.86, -0.274, 0, (1.5, 1, 1.386))
            place("D6", x, gz - 0.65, -3.02, 0, 1.45)
    for i in range(15):
        x = (i - 7) * 3
        h = rnd(1.5, 4.4)
        place("D1", x, gz - 12, -0.66, 0, (1, 2.85, h / 1.4))
        place("D3", x, gz - 14, -0.38, 0, (1.5, 3, rnd(1, 2.5)))
        if i % 3 == 0:
            place("D5", x, gz - 10.43, h - 0.65, 0, (1.63, 1, (h - 0.33) / 2))
            place("D6", x, gz - 10.13, -0.3, 0, 1.63)
        else:
            for k in range(5):
                place("E6", x + rnd(-1.32, 1.32), gz - rnd(9.4, 10.4), -0.49, rnd(0, 6), rnd(0.92, 2.41))
    for i in [-1, 1]:
        for j in range(9):
            x = i * (8.9 + rnd(-0.3, 0.5))
            z = -7 + j * 2
            y = rnd(-0.66, 0.35)
            place("D2", x, z, y - 1.4, -i * pi / 2, (1, 1.25, 1))
            place("D3", x, z, -3.53, -i * pi / 2, (1, 1.8, 1))
            place("E6", x, z, y, rnd(0, 6), rnd(1.18, 2.3))
            place("E5", x - i * 0.55, z + 0.38, y, 0, 0.92)
            place("E4", x - i * 0.71, z - 0.11, y, 0, 1.12)
            if j % 4 == 0:
                place("C5", x, z - 0.57, y)
            if j % 3 != 0:
                place("E1", x - i * 0.66, z - 0.38, y, 0, 1.26)
    for j in range(29):
        x = rnd(-8, 8)
        z = gz - rnd(1.53, 2.05)
        if abs(x - gx) < 1.45 or any(abs(x - px) < 0.92 and pz == gz - 1 for px, pz in sites):
            continue
        place("E1", x, z, 0.258, 0, rnd(1.1, 1.92))
        place(rng.choice(["E3", "E4", "E5", "E6"]), x, z, 0.313, 0, rnd(0.49, 0.86))
    for x in [-10.4, 8.6, 14]:
        for dx in [-1, 1]:
            place("D2", x + dx, gz - 9, -1.45)
        place("C4", x, gz - 9, -0.05, 0.13, 1.09)
    place("D2", 3.75, gz - 9.54, -1.42, 0.17, 1.02)
    place("C3", 3.75, gz - 9.54, 0.01, -0.3, 0.96)
    for x, z in [(3.75, gz - 9.54), (-10.4, gz - 9), (8.6, gz - 9)]:
        for i in range(8):
            place("E6", x + rnd(-1.6, 1.6), z + rnd(0.77, 1.27), -0.38, rnd(0, 6), rnd(0.61, 1.5))
            place("E3", x + rnd(-1, 1), z + 0.78, 0.04, rnd(0, 6), rnd(0.6, 1))
    if hairpin:
        place("C6", -3.1, -7, -0.31, 0, 1.44)
        for x in [-5.24, -1.03]:
            place("E6", x, -7, -0.33, 0, 1.15)
            place("E5", x, -7, 0.082, 0, 0.77)
    cast = [
        ("G1", -5.67),
        ("G3", -4.81),
        ("G3", -1.08),
        ("G2", 0.21),
        ("G1", 1.34),
        ("G2", 2.76),
        ("G3", 4.01),
    ]
    if hairpin:
        cast = [("G4", -4.54), ("G5", -3.04), ("G6", -1.55), ("G3", -0.38), ("G1", 1.02), ("G2", 2.6)]
    for j, (asset, x) in enumerate(cast):
        place(asset, x, gz + 0.51 + (-1) ** j * 0.209, 0.008, 0.82 if j % 2 else 0.65)
    if not hairpin:
        demo(groups["Demo"], (-2.5, -3.5), [sites[5], sites[1]])
    file = "hairpin" if hairpin else "s-bend"
    (base / (file + ".json")).write_text(
        json.dumps({"route": route, "sites": sites, "instances": records}, separators=(",", ":")) + "\n"
    )
    print(file, len(road), "deck tiles", len(records), "instances")
    return scene


stage()
bend = level(False)
hair = level(True)


def render(scene, label):
    bpy.context.window.scene = scene
    scene.render.filepath = str(base / "renders" / (label + ".png"))
    bpy.ops.render.render(write_still=True, scene=scene.name)


def lineup():
    study = bpy.data.scenes.new("04 • Study | Cast and crystals")
    setup(study, (0, 0, 0.58), (1.72, -14.5, 7.88), 9.65)
    study.world.mist_settings.start = 22
    group = collection(study, "Study • actors")
    for i in range(6):
        x = (i - 2.5) * 1.48
        instance(group, "G" + str(i + 1), (x, -1.88, 0.007), 0.63)
        instance(group, "F" + str(i + 1), (x, 1.87, 0.3))
        instance(group, "A1", (x, 1.87, 0.3), 0, (1.48, 1.5, 2))
    global root, key, current
    current = group
    key = "Studio"
    root = None
    box(0, 0, -0.18, 30, 30, 0.36, "Board", 0)
    finish("Stage")
    study.frame_set(2)
    return study


study = lineup()
for label, scene in [("lineup", study), ("intake", bend), ("hairpin", hair), ("library", library)]:
    if label in args:
        render(scene, label)


def save():
    bpy.context.window.scene = library
    # The source collections stay directly editable in the first scene.
    for obj in list(library.objects):
        if not obj.instance_collection:
            continue
        col = obj.instance_collection
        id = col.name[:2]
        group = obj.users_collection[0]
        group.children.link(col)
        roots[id].location = col.instance_offset = obj.location.copy()
        bpy.data.objects.remove(obj, do_unlink=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = False
                space.shading.type = "MATERIAL"
                space.shading.use_scene_lights = True
                space.shading.use_scene_world = True
                space.region_3d.view_perspective = "CAMERA"
                space.region_3d.view_camera_zoom = 5
    # Repeat shorter loops through one full crystal revolution.
    for obj, length in tracks.items():
        obj.animation_data.nla_tracks[0].strips[0].repeat = spin_frames / length
    for image in bpy.data.images:
        if image.source == "FILE":
            image.pack()
    bpy.ops.wm.save_as_mainfile(filepath=str(base / "Moonwell.blend"), compress=True)


if "wide" in args:
    for s, k in [(bend, "s-bend"), (hair, "turn")]:
        cam = s.camera
        pos = cam.location.copy()
        aim = V((0, 0, 0.1))
        cam.location = aim + V((2, -14, 18.3))
        cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.world.mist_settings.start = 25
        render(s, k)
        s.world.mist_settings.start = 18
        cam.location = pos
        cam.rotation_euler = (V((-0.53, 3.42, 0.22)) - pos).to_track_quat("-Z", "Y").to_euler()
if "export" in args:
    runpy.run_path(str(base / "export.py"))["export_catalog"](sources, base / "moonwell.glb")
if "save" in args:
    save()
