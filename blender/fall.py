"""Things let fall into what holds them, one after another, each coming to rest on it or on those before it (item 1834, the vegetables heaped up
out of their sacks, crates and basket: they lay in rings set by hand and in a height field's heaps, with dark gaps between them). Blender's
rigid bodies (Bullet), worked out ten times life size, where its margins are next to nothing.

However few of them the game shows (the first so many), none hangs in the air: each has only what holds them, and those before it, under it.

    fall = Fall([crate, paper])
    where = fall.put(mesh, 0.9, [(x, y, turn), ...], lambda m: how good it lies there, less is better, or None: not there)

in Blender's frame, life size; `where` its matrix (None: none of the tries would do), the thing itself for the caller to make. Each place is felt
for first (let straight down till it touches), and it's let go over the few that are best so: a heap with few gaps in it wants many places tried,
and letting it down is a tenth of the work of letting it fall.

heap() lets a whole pile fall so; it, lay() and fence() are told where in the game's frame (x along, y up, z out).
"""
import random

import bpy
from mathutils import Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

BIG = 10.0


def _b(x, y, z):
    """the game's (three's) frame into Blender's: y up there, z up here"""
    return Vector((x, -z, y))


def at_game(m):
    """where a matrix (Blender's) puts a thing's middle, in the game's frame"""
    t = m.translation
    return t.x, t.z, -t.y


def lay(along, front=(0, 1, 0), roll=0.0):
    """the turn that lays a thing made standing (its long way, its stalk's end, up) along `along`, its own front (its +x: an ear of corn's, where its
    husk's torn open) toward `front`, rolled `roll` about itself"""
    a = _b(*along).normalized()
    u = _b(*front)
    u = (u - a * u.dot(a)).normalized()
    return Matrix((u, a.cross(u), a)).transposed().to_quaternion() @ Quaternion((0, 0, 1), roll)


def any_way(rnd):
    return Quaternion([rnd.gauss(0, 1) for _ in range(4)]).normalized()


def fence(x0, x1, y0, y1, z0, z1):
    """a board only what falls finds"""
    bpy.ops.mesh.primitive_cube_add(size=1, location=_b((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    o = bpy.context.view_layer.objects.active
    o.scale = (x1 - x0, z1 - z0, y1 - y0)
    bpy.context.view_layer.update()
    return o


def heap(fall, bodies, scale, zone, turn, good, seed_, what="", tries=60, vary=0.04, top=None):
    """a pile of them: `bodies` (meshes) one after another, each felt for at `tries` places in `zone` (rnd, how many there are already -> x, z), turned
    as `turn` (the same two) says, and left where it lies best (`good`, of where its middle came to rest and its matrix: less is better, None:
    not there; and none of it over `top`), no two quite of a size (`vary`). Where there's no room for one, the last few before it are taken out
    again and laid another way. Each one's matrix, the lowest first, and how often some were taken back"""
    rnd = random.Random(seed_)
    laid, backs = [], 0
    while len(laid) < len(bodies):
        k = len(laid)
        size = scale * rnd.uniform(1 - vary, 1 + vary)
        for more in (1, 3):
            tried = []
            for _ in range(tries * more):
                x, z = zone(rnd, k)
                tried.append((x, -z, turn(rnd, k)))

            def fits(m):
                return None if top is not None and max((m @ v.co).z for v in bodies[k].vertices) > top else good(*at_game(m), m)
            where = fall.put(bodies[k], size, tried, fits, tries // 10 * more, 0.0 if more == 1 else 0.3)
            if where is not None:
                break
        if where is None:
            backs += 1
            if not laid or backs > 10:
                raise RuntimeError(f"HEAP {what}: no room for {bodies[k].name} after {k}")
            n = min(1 + backs // 2, k)
            fall.back(n)
            del laid[-n:]
            continue
        laid.append(where)
    return laid, backs


class Fall:
    FRAMES = 84

    def __init__(self, holders, avoid=(), beside=(), friction=1.2):
        """`holders`: what they fall into (objects, as they stand); `avoid`: what they mustn't come to rest through (a basket's handle), fallen past;
        `beside`: what's heaped next to them, solid as they fall, but that they lie by themselves without (it may be gone before they are)"""
        self.scene, self.friction = bpy.context.scene, friction
        if self.scene.rigidbody_world is None:
            bpy.ops.rigidbody.world_add()
        w = self.scene.rigidbody_world
        w.substeps_per_frame, w.solver_iterations = 12, 30
        # (as heavy as ten times as big, so they fall and settle as fast as they'd seem to at life size)
        self.scene.gravity = (0, 0, -9.81 * BIG / 2)
        w.point_cache.frame_start, w.point_cache.frame_end = 1, self.FRAMES + 1
        self.bodies, self.meshes = [], {}
        self.heap, self.tops = ([], []), []     # (all that's come to rest: its points and faces; what a thing let down meets: the holders, the heap)
        self.laid = []                          # (each that has: its body, how many points and faces there were before it)
        bpy.context.view_layer.update()
        self.tops.append(self._holder(holders, 0))
        self.avoid = [self._tree(o.data, Matrix.Scale(BIG, 4) @ o.matrix_world) for o in avoid]
        self.beside = [self._holder(beside, 1)] if beside else []

    def _holder(self, things, layer):
        """some of what stands there, one body of them all, met by what's on its `layer`"""
        pts, faces = [], []
        for o in things:
            m, n = Matrix.Scale(BIG, 4) @ o.matrix_world, len(pts)
            pts += [m @ v.co for v in o.data.vertices]
            faces += [[n + i for i in p.vertices] for p in o.data.polygons]
        me = bpy.data.meshes.new("Holders")
        me.from_pydata(pts, [], faces)
        self._meet(self._body(me, Matrix.Identity(4), "PASSIVE", "MESH"), layer)
        return self._tree(me, Matrix.Identity(4))

    @staticmethod
    def _meet(o, *layers):
        o.rigid_body.collision_collections = [k in layers for k in range(20)]

    @staticmethod
    def _tree(me, m):
        return BVHTree.FromPolygons([m @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])

    def _body(self, me, m, kind, shape):
        o = bpy.data.objects.new("Falling", me)
        self.scene.collection.objects.link(o)
        o.matrix_world = m
        bpy.context.view_layer.update()
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.rigidbody.object_add(type=kind)
        b = o.rigid_body
        b.collision_shape, b.friction, b.restitution = shape, self.friction, 0.0
        b.use_margin, b.collision_margin = True, 0.012
        b.linear_damping, b.angular_damping = 0.35, 0.85
        self.bodies.append(o)
        return o

    def _over(self, me, x, y, turn):
        """`me` (big) turned so over (x, y): let down till it all but touches what's under it"""
        m = Matrix.Translation((x, y, 0)) @ turn.to_matrix().to_4x4()
        up = None
        for v in me.vertices:
            p = m @ v.co
            for t in self.tops + self.beside:
                hit = t.ray_cast(Vector((p.x, p.y, 1000.0)), Vector((0, 0, -1)))[0]
                if hit is not None:
                    up = max(up, hit.z - p.z) if up is not None else hit.z - p.z
        return None if up is None else Matrix.Translation((0, 0, up + 0.05)) @ m

    def _life(self, m, scale):
        """a big one's matrix at life size, the thing drawn at `scale`"""
        loc, rot, _ = m.decompose()
        return Matrix.Translation(loc / BIG) @ rot.to_matrix().to_4x4() @ Matrix.Scale(scale, 4)

    def _rest(self, o, m):
        """where it comes to rest, let go at `m` (None: rolling still, it won't stay there)"""
        o.matrix_world = m
        for f in range(1, self.FRAMES + 1):
            self.scene.frame_set(f)
            if f == self.FRAMES - 6:
                was = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.translation.copy()
        end = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world.copy()
        self.scene.frame_set(1)
        if (end.translation - was).length > 0.02 * BIG / 10:
            return None
        loc, rot, _ = end.decompose()
        return Matrix.Translation(loc) @ rot.to_matrix().to_4x4()

    def put(self, me, scale, tries, good, drops=6, apart=0.0):
        """one more, `me` drawn at `scale`, let down at each of `tries` (x, y, its turn: a quaternion), let go over the best `drops` of them and kept
        where it lies best; `apart`: how far apart those are (of its own reach): where the lowest place won't do, another may"""
        key = (me.name, round(scale, 5))
        if key not in self.meshes:
            big = me.copy()
            big.materials.clear()
            big.transform(Matrix.Scale(BIG * scale, 4))
            self.meshes[key] = big
        big, o, best, felt = self.meshes[key], None, None, []
        for x, y, turn in tries:
            m = self._over(big, x * BIG, y * BIG, turn)
            k = None if m is None else good(self._life(m, scale))
            if k is not None:
                felt.append((k, len(felt), m))
        felt.sort()
        reach, over = apart * max(v.co.length for v in big.vertices), []
        for f in felt:
            if all((f[2].translation - g[2].translation).xy.length >= reach for g in over):
                over.append(f)
        for _, _, m in over[:drops]:
            if o is None:
                o = self._body(big, m, "ACTIVE", "CONVEX_HULL")
            self._meet(o, 0, 1)
            end = self._rest(o, m)
            if end is not None and self.beside:
                # (and there again with nothing beside it: what leaned on that would hang in the air once it's gone)
                self._meet(o, 0)
                end = self._rest(o, end)
            if end is None or any(t.overlap(self._tree(big, end)) for t in self.avoid + self.beside):
                continue
            k = good(self._life(end, scale))
            if k is not None and (best is None or k < best[0]):
                best = (k, end)
        if best is None:
            if o is not None:
                self._drop(o)
            return None
        end = best[1]
        o.matrix_world = end
        o.rigid_body.type = "PASSIVE"
        bpy.context.view_layer.update()
        pts, faces = self.heap
        n = len(pts)
        self.laid.append((o, n, len(faces)))
        pts += [end @ v.co for v in big.vertices]
        faces += [tuple(n + i for i in p.vertices) for p in big.polygons]
        self.tops[1:] = [BVHTree.FromPolygons(pts, faces)]
        return self._life(end, scale)

    def back(self, n):
        """the last `n` of them out again"""
        for _ in range(n):
            o, a, b = self.laid.pop()
            self._drop(o)
            del self.heap[0][a:], self.heap[1][b:]
        self.tops[1:] = [BVHTree.FromPolygons(*self.heap)] if self.laid else []

    def _drop(self, o):
        self.bodies.remove(o)
        bpy.data.objects.remove(o, do_unlink=True)

    def done(self):
        """the fall's own things out of the scene again"""
        held = [o.data for o in self.bodies]
        for o in list(self.bodies):
            self._drop(o)
        for me in {*held, *self.meshes.values()}:
            if me.users == 0:
                bpy.data.meshes.remove(me)
        self.meshes = {}
        if self.scene.rigidbody_world is not None and not any(o.rigid_body for o in self.scene.objects):
            bpy.ops.rigidbody.world_remove()
