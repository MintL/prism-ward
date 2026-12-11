"""Export an edited Moonwell library or a layout from a saved .blend in background mode."""

import argparse
import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix


def export_catalog(sources, output):
    previous = bpy.context.window.scene
    # Keep one origin per prototype. The library display translations never ship.
    stage = bpy.data.scenes.new("Export")
    bpy.context.window.scene = stage
    stage.render.fps = 24
    stage.frame_start = 1
    stage.frame_end = previous.frame_end + 1
    stage.frame_set(1)
    for col in sources.values():
        stage.collection.children.link(col)
    bpy.ops.export_scene.gltf(
        filepath=str(output),
        export_format="GLB",
        use_active_scene=True,
        export_yup=True,
        export_apply=True,
        export_extras=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_force_sampling=True,
        export_anim_slide_to_zero=True,
        export_vertex_color="MATERIAL",
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
    )
    bpy.context.window.scene = previous
    bpy.data.scenes.remove(stage)


def library_parts():
    parts = {}
    for col in bpy.data.collections:
        if not col.asset_data:
            continue
        for root in col.objects:
            key = root.get("asset")
            if key:
                if key in parts:
                    raise ValueError(f"Duplicate Moonwell ID {key}")
                parts[key] = col
    if not parts:
        raise ValueError("No marked Moonwell collections in this file")
    return parts


def export_layout(parts, scene, output):
    ids = {col: key for key, col in parts.items()}
    bpy.context.window.scene = scene
    bpy.context.view_layer.update()
    instances = []
    sites = []
    for obj in scene.objects:
        if obj.instance_type != "COLLECTION" or obj.instance_collection not in ids:
            continue
        key = ids[obj.instance_collection]
        world = obj.matrix_world
        (x, y, z), rot, (sx, sy, sz) = world.decompose()
        yaw = rot.to_euler().z
        model = Matrix.LocRotScale((x, y, z), Matrix.Rotation(yaw, 3, "Z"), (sx, sy, sz))
        if min(sx, sy, sz) <= 0 or any(
            abs(a - b) > 0.0001 for row, other in zip(model, world) for a, b in zip(row, other)
        ):
            raise ValueError(f"{obj.name} needs positive scale, no shear and only Z rotation")
        values = [round(v, 5) for v in (x, z, -y, yaw, sx, sz, sy)]
        instances.append([key, *values])
        if key == "A6" or key.startswith("F"):
            sites.append([values[0], values[2]])
    if not instances:
        raise ValueError(f"No Moonwell collection instances in {scene.name}")
    output.write_text(json.dumps({"sites": sites, "instances": instances}, separators=(",", ":")) + "\n")
    print(f"Exported {len(instances)} instances from {scene.name} to {output}")


def main():
    if not bpy.app.background:
        raise RuntimeError("Run in a separate background Blender process")
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--scene", help="Export placements in the named scene instead of the full library")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    parts = library_parts()
    if args.scene:
        if args.output.suffix != ".json":
            parser.error("Use a .json output for a layout")
        export_layout(parts, bpy.data.scenes[args.scene], args.output)
    else:
        if args.output.suffix != ".glb":
            parser.error("Use a .glb output for the catalog")
        # Work only in memory. Leave the artist's saved library and its display offsets intact.
        for key, col in parts.items():
            root = next(obj for obj in col.objects if obj.get("asset") == key)
            root.location -= col.instance_offset
            col.instance_offset = (0, 0, 0)
            for obj in col.objects:
                if obj.animation_data:
                    for track in obj.animation_data.nla_tracks:
                        if track.name in (key + "_Walk", key + "_Float"):
                            for strip in track.strips:
                                strip.repeat = 1
        export_catalog(parts, args.output)


if __name__ == "__main__":
    main()
