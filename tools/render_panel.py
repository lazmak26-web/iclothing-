"""Renders the home page's shop wall and hangers with Blender's Cycles.

  pip install bpy pillow
  python tools/render_panel.py OUT_DIR [scale] [samples]

One unit is 100 CSS pixels. The wall is drawn at 1536 x 704 and tiles sideways: boards, lamps
and brackets all repeat on that width. The rail's center is 116px from the top.
"""
import math
import random
import sys

import bpy
from mathutils import Vector

OUT = sys.argv[1]
SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 2
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 64
W, H, BOARD, RAIL_Z = 15.36, 7.04, 0.64, 7.04 - 1.16


def reset(width, height, pixels, transparent):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.render.film_transparent = transparent
    scene.render.resolution_x, scene.render.resolution_y = pixels
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    world = bpy.data.worlds.new("w")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (1, 0.96, 0.9, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.3
    cam = bpy.data.cameras.new("c")
    cam.type = "ORTHO"
    cam.ortho_scale = max(width, height)
    obj = bpy.data.objects.new("c", cam)
    obj.location = (width / 2, -20, height / 2)
    obj.rotation_euler = (math.pi / 2, 0, 0)
    scene.collection.objects.link(obj)
    scene.camera = obj
    return scene


def node(tree, kind, **inputs):
    n = tree.nodes.new(kind)
    for key, value in inputs.items():
        n.inputs[key.replace("_", " ")].default_value = value
    return n


def wood(name, dark, light, rough, grain=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    bsdf = t.nodes["Principled BSDF"]
    coord = t.nodes.new("ShaderNodeTexCoord")
    info = t.nodes.new("ShaderNodeObjectInfo")
    shift = t.nodes.new("ShaderNodeVectorMath")
    shift.operation = "ADD"
    spread = t.nodes.new("ShaderNodeVectorMath")
    spread.operation = "SCALE"
    spread.inputs["Scale"].default_value = 60
    t.links.new(info.outputs["Random"], spread.inputs[0])
    t.links.new(coord.outputs["Object"], shift.inputs[0])
    t.links.new(spread.outputs[0], shift.inputs[1])
    # Long cathedral grain, then the fine pores inside it.
    stretch = node(t, "ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (1.6 * grain, 1.6 * grain, 0.16 * grain)
    t.links.new(shift.outputs[0], stretch.inputs[0])
    rings = node(t, "ShaderNodeTexNoise", Scale=1.5, Detail=3, Distortion=0.6)
    t.links.new(stretch.outputs[0], rings.inputs["Vector"])
    bands = node(t, "ShaderNodeMath")
    bands.operation = "MULTIPLY"
    bands.inputs[1].default_value = 11
    t.links.new(rings.outputs[0], bands.inputs[0])
    saw = t.nodes.new("ShaderNodeMath")
    saw.operation = "PINGPONG"
    saw.inputs[1].default_value = 1
    t.links.new(bands.outputs[0], saw.inputs[0])
    pore_map = node(t, "ShaderNodeMapping")
    pore_map.inputs["Scale"].default_value = (55 * grain, 55 * grain, 1.3 * grain)
    t.links.new(shift.outputs[0], pore_map.inputs[0])
    pores = node(t, "ShaderNodeTexNoise", Scale=1, Detail=5, Roughness=0.65)
    t.links.new(pore_map.outputs[0], pores.inputs["Vector"])
    mix = t.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 0.2
    t.links.new(saw.outputs[0], mix.inputs[0])
    half = t.nodes.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = 0.8
    t.links.new(pores.outputs[0], half.inputs[0])
    t.links.new(half.outputs[0], mix.inputs[2])
    ramp = t.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (*dark, 1)
    ramp.color_ramp.elements[1].position = 0.75
    ramp.color_ramp.elements[1].color = (*light, 1)
    t.links.new(mix.outputs[0], ramp.inputs[0])
    # Each board comes from another part of the tree.
    tone = t.nodes.new("ShaderNodeHueSaturation")
    value = t.nodes.new("ShaderNodeMapRange")
    value.inputs["To Min"].default_value = 0.86
    value.inputs["To Max"].default_value = 1.1
    t.links.new(info.outputs["Random"], value.inputs[0])
    t.links.new(value.outputs[0], tone.inputs["Value"])
    t.links.new(ramp.outputs[0], tone.inputs["Color"])
    t.links.new(tone.outputs[0], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bump = node(t, "ShaderNodeBump", Strength=0.22, Distance=0.02)
    t.links.new(pores.outputs[0], bump.inputs["Height"])
    t.links.new(bump.outputs[0], bsdf.inputs["Normal"])
    return m


def metal(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = 1
    b.inputs["Roughness"].default_value = rough
    return m


BRASS = (0.72, 0.46, 0.17)


def cylinder(a, b, radius, material):
    a, b = Vector(a), Vector(b)
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=64, radius=radius, depth=(b - a).length, location=(a + b) / 2
    )
    o = bpy.context.object
    o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.shade_smooth_by_angle()
    o.data.materials.append(material)
    return o


def box(center, size, bevel, material):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    mod = o.modifiers.new("b", "BEVEL")
    mod.width, mod.segments = bevel, 4
    o.data.materials.append(material)
    return o


def lamp(location, target, size, power, color=(1, 0.86, 0.68), size_y=None):
    data = bpy.data.lights.new("l", "AREA")
    data.energy, data.color, data.size = power, color, size
    if size_y:
        data.shape, data.size_y = "RECTANGLE", size_y
    o = bpy.data.objects.new("l", data)
    o.location = location
    o.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def spot(x):
    data = bpy.data.lights.new("s", "SPOT")
    data.energy, data.color = 3400, (1, 0.83, 0.64)
    data.spot_size, data.spot_blend, data.shadow_soft_size = math.radians(48), 1, 0.12
    o = bpy.data.objects.new("s", data)
    o.location = (x, -2.6, H + 1.9)
    o.rotation_euler = (Vector((x, 0, H - 3.6)) - o.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def render(scene, path):
    scene.render.filepath = f"{OUT}/{path}.png"
    bpy.ops.render.render(write_still=True)


def wall():
    scene = reset(W, H, (round(W * 100 * SCALE), round(H * 100 * SCALE)), False)
    oak = wood("oak", (0.235, 0.148, 0.08), (0.47, 0.34, 0.215), 0.48)
    brass = metal("brass", BRASS, 0.2)
    random.seed(4)
    count = round(W / BOARD)
    for i in range(-3, count + 3):
        o = box((BOARD * (i + 0.5), 0.1, H / 2), (BOARD - 0.012, 0.2, H + 6), 0.022, oak)
        o.location.y += random.Random(i % count).uniform(-0.008, 0.008)
    box((W / 2, 0.32, H / 2), (W + 8, 0.1, H + 6), 0.01, oak)
    cylinder((-5, -0.62, RAIL_Z), (W + 5, -0.62, RAIL_Z), 0.058, brass)
    for i in range(-1, 4):
        x = W / 3 * (i + 0.5)
        cylinder((x, 0, RAIL_Z), (x, -0.62, RAIL_Z), 0.036, brass)
        cylinder((x, 0, RAIL_Z), (x, -0.05, RAIL_Z), 0.15, brass)
        cylinder((x - 0.05, -0.62, RAIL_Z), (x + 0.05, -0.62, RAIL_Z), 0.08, brass)
    for i in range(-2, 8):
        spot(W / 6 * (i + 0.5))
    lamp((W / 2, -7, H + 3), (W / 2, 0, H / 2), 30, 620, (1, 0.95, 0.88), 3)
    render(scene, "wall")


def hanger(name, clips):
    # 200 x 92 hundredths: the width of a garment, the hook over the rail at the top.
    scene = reset(2, 0.92, (round(400 * SCALE), round(184 * SCALE)), True)
    walnut = wood("walnut", (0.045, 0.02, 0.01), (0.17, 0.085, 0.042), 0.32, 3)
    brass = metal("brass", BRASS, 0.18)
    lamp((0.3, -1.6, 3.2), (1, 0, 0.4), 0.7, 75)
    lamp((3.2, -1.4, 0.8), (1, 0, 0.4), 0.5, 16, (1, 1, 1))
    lamp((-1.2, -1.4, 0.6), (1, 0, 0.4), 0.3, 10, (1, 0.9, 0.75))
    top, r = 0.905, 0.018
    # The hook is turned across the rail, so from the front it is a wire going over it.
    curve = bpy.data.curves.new("hook", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", r, 8
    s = curve.splines.new("POLY")
    ring = 0.085
    points = [(1, 0, 0.46), (1, 0, 0.6), (1, -0.02, 0.68)]
    for k in range(25):
        angle = math.radians(-60 - k * 10)
        points.append((1, ring * math.cos(angle) * -1 + 0, top - ring - r + ring * math.sin(angle) * -1))
    points = points[:3] + [p for p in points[3:]]
    s.points.add(len(points) - 1)
    for point, p in zip(s.points, points):
        point.co = (*p, 1)
    o = bpy.data.objects.new("hook", curve)
    scene.collection.objects.link(o)
    curve.materials.append(brass)
    cylinder((1, -0.1, 0.5), (1, -0.1, top - 0.03), r, brass)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(1, -0.1, top - 0.03), segments=32)
    bpy.context.object.data.materials.append(brass)
    if clips:
        cylinder((0.3, 0, 0.4), (1.7, 0, 0.4), 0.026, brass)
        cylinder((1, -0.06, 0.38), (1, -0.06, 0.52), 0.034, brass)
        for x in (0.46, 1.54):
            box((x, -0.05, 0.25), (0.13, 0.07, 0.34), 0.02, brass)
    else:
        cylinder((1, -0.06, 0.44), (1, -0.06, 0.52), 0.032, brass)
        data = bpy.data.curves.new("arm", "CURVE")
        data.dimensions, data.bevel_depth, data.bevel_resolution = "3D", 0.05, 10
        data.use_fill_caps = True
        arm = data.splines.new("BEZIER")
        arm.bezier_points.add(2)
        for bp, p in zip(arm.bezier_points, [(0.76, 0, 0.3), (1, -0.04, 0.42), (1.24, 0, 0.3)]):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = "AUTO"
        o = bpy.data.objects.new("arm", data)
        scene.collection.objects.link(o)
        data.materials.append(walnut)
    render(scene, name)


hanger("hanger", False)
hanger("hanger-clips", True)
wall()
