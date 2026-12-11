"""Rebuild public/body.bin with Python 3 using the MakeHuman hm08 base mesh.

    curl -fL -o /tmp/base.obj https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj
    python3 scripts/prepare-body.py /tmp/base.obj

Mesh © 2020 Data Collection AB, Joel Palmius and Jonas Hauquier, released
under CC0 1.0. https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md
"""

import hashlib
import math
import struct
import sys
from collections import defaultdict
from pathlib import Path


BASE_SHA256 = '8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c'


def blend(a, b, t):
    t = min(1, max(t, 0))
    return a + (b - a) * t * t * (3 - 2 * t)


def rotate(x, y, degrees):
    angle = math.radians(degrees)
    c, s = math.cos(angle), math.sin(angle)
    return x * c - y * s, x * s + y * c


def pose(vertex):
    """Open the elbows, relax the wrists, and narrow the stance."""
    x, y, z = vertex
    side = math.copysign(1, x)
    x = abs(x)
    if x > 1.55 and y > 1:
        # Pivot around the hm08 shoulder, elbow and wrist joint centers.
        shoulder = (x - 1.55) / 0.72
        upper_x, upper_y = rotate(x - 1.68, y - 5.25, -22)
        elbow_x, elbow_y = rotate(3.13 - 1.68, 3.49 - 5.25, -22)
        forearm = (x - 3.13) * 0.6 - (y - 3.49) * 0.6 + (z - 0.13) * 0.45
        wrist = (forearm - 1.95) / 0.65
        wx, wy = rotate(4.31 - 3.13, 2.45 - 3.49, -33)
        dx, dy = rotate(x - 4.31, y - 2.45, blend(-33, -8, wrist))
        dy, dz = rotate(wy + dy, z - 0.13, 40)
        elbow = (forearm + 0.45) / 0.9
        arm = blend(0, 1, (x - 1.75) / 1.52)
        x = blend(x, 1.68 + blend(upper_x, elbow_x + wx + dx, elbow), shoulder)
        elbow_height = 5.25 + blend(upper_y, elbow_y + dy, elbow)
        y = blend(y, elbow_height - 0.39 * arm - blend(0, 0.28, forearm / 2.1), shoulder)
        z = blend(z, 0.13 + dz, elbow)
        # Preserve the profile of thin wrists through smoothing.
        axis = 2.36 + (2.7 - y) * 0.154
        x += blend(0, 0.32 * (x - axis), (forearm - 0.5) / 1.75)
        x += blend(0, 0.08, (x - 2.73) / 0.14) * blend(0, 1, -y / 0.6)
        x -= blend(0, 0.22, -y / 1.4)
    else:
        x -= blend(0, 0.96, (1 - y) / 9)
        x += blend(0, 0.2 * (x - 1.24), -y - 7)
        if y < -7.14:
            z -= blend(0, 0.38, z / 2)
        if y > 6.44 and z > 0.53:
            # Replace eyes and mouth with an unfeatured face.
            oval = 1 - (x / 0.88) ** 2 - ((y - 7.25) / 1.26) ** 2
            if oval > 0:
                z = blend(z, 0.38 + 1.08 * math.sqrt(oval), (z - 0.53) / 0.4)
        if 3.15 < y < 4.8:
            z = min(z, 1.34)
    return x * side, y, z - 0.26


def load(path):
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != BASE_SHA256:
        raise ValueError('Expected MakeHuman hm08 base.obj')
    verts, faces = [], []
    body = False
    for line in data.decode().splitlines():
        if line.startswith('v '):
            verts.append(pose(map(float, line.split()[1:])))
        elif line.startswith('g '):
            body = line == 'g body'
        elif body and line.startswith('f '):
            a, b, c, d = [int(i.split('/')[0]) - 1 for i in line.split()[1:]]
            faces.extend([(a, b, c), (a, c, d)])
    return verts, faces


def voxelize(verts, faces, pitch=0.06):
    """Fill the front-to-back envelope, removing internal facial features."""
    depths = defaultdict(list)
    scaled = [(x / pitch, y / pitch, z / pitch) for x, y, z in verts]
    for i, j, k in faces:
        (ax, ay, az), (bx, by, bz), (cx, cy, cz) = scaled[i], scaled[j], scaled[k]
        area = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(area) < 1e-9:
            continue
        for x in range(math.ceil(min(ax, bx, cx)), math.floor(max(ax, bx, cx)) + 1):
            for y in range(math.ceil(min(ay, by, cy)), math.floor(max(ay, by, cy)) + 1):
                u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / area
                v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / area
                if min(u, v, 1 - u - v) >= -1e-8:
                    depths[x, y].append(u * az + v * bz + (1 - u - v) * cz)
    # Antialias before meshing. This unifies small details like fingertips.
    voxels = defaultdict(int)
    for (x, y), zs in depths.items():
        for z in range(math.ceil(min(zs)), math.floor(max(zs)) + 1):
            voxels[(x + 1) // 3, (y + 1) // 3, (z + 1) // 3] += 1
    for axis in range(3):
        smooth = defaultdict(int)
        for p, weight in voxels.items():
            for d in (-1, 0, 1):
                q = list(p)
                q[axis] += d
                smooth[tuple(q)] += weight * (2 - abs(d))
        voxels = smooth

    def threshold(p):
        # Lower occupancy at the hands keeps the fingertips connected.
        x, y, _ = (i * pitch * 3 for i in p)
        if abs(x) > 2.1:
            return blend(530, 290, (1.06 - y) / 2.3)
        return 540

    return {p for p, weight in voxels.items() if weight >= threshold(p)}


def surface(voxels):
    """Keep exterior quads and smooth the shell into a neutral mannequin."""
    vertices, quads = {}, []
    neighbors = defaultdict(set)
    for point in sorted(voxels):
        for axis in range(3):
            for sign in (-1, 1):
                other = list(point)
                other[axis] += sign
                if tuple(other) in voxels:
                    continue
                quad = []
                for u, v in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                    offset = [sign, u, v * sign]
                    corner = tuple(p + 0.5 * offset[(i - axis) % 3] for i, p in enumerate(point))
                    quad.append(vertices.setdefault(corner, len(vertices)))
                quads.append(quad)
                for a, b in zip(quad, quad[1:] + quad[:1]):
                    neighbors[a].add(b)
                    neighbors[b].add(a)

    points = list(vertices)
    if len(points) - len(quads) != 2:
        raise ValueError('Unexpected topology for closed body mesh')

    adjacent = [sorted(neighbors[i]) for i in range(len(points))]
    for _ in range(10):
        updated = []
        for p, indices in zip(points, adjacent):
            axes = zip(p, *(points[j] for j in indices))
            updated.append(tuple(sum(values) / len(values) for values in axes))
        points = updated
    return points, quads


def save(points, quads):
    low, high = min(y for _, y, _ in points), max(y for _, y, _ in points)
    scale = 65534 / (high - low)
    center = (high + low) / 2
    with Path('public/body.bin').open('wb') as out:
        out.write(struct.pack('<H', len(points)))
        for x, y, z in points:
            xyz = [round(v * scale) for v in (x, y - center, z)]
            out.write(struct.pack('<3h', *xyz))
        for quad in quads:
            out.write(struct.pack('<4H', *quad))


if __name__ == '__main__':
    save(*surface(voxelize(*load(sys.argv[1]))))
