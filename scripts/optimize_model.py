import bpy, sys, os
from mathutils import Vector
src, dst, ratio = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
def tris():
    return sum(len(o.data.polygons) for o in meshes)
before=tris()
for o in meshes:
    bpy.context.view_layer.objects.active=o
    m=o.modifiers.new('Technical polygon reduction','DECIMATE')
    m.ratio=float(ratio)
    bpy.ops.object.modifier_apply(modifier=m.name)
# The editor deliberately uses plain, editable materials; preserving original UV coordinates
# and base material, but dropping image textures to avoid mobile GPU memory overhead.
for mat in bpy.data.materials:
    if mat.use_nodes:
        for node in list(mat.node_tree.nodes):
            if node.type=='TEX_IMAGE':
                mat.node_tree.nodes.remove(node)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_yup=True,export_materials='EXPORT',export_animations=False)
print('RESULT',before,tris(),os.stat(src).st_size,os.stat(dst).st_size)
