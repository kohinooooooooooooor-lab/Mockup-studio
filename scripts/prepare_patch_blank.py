import bpy, sys, math, os, bmesh
from mathutils import Matrix, Vector
src,dst,kind=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
all_meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
print([(o.name,[m.name for m in o.data.materials]) for o in all_meshes])
if kind=='round':
    keep=[o for o in all_meshes if o.name in ('Object_8','Object_9')]
    assert len(keep)==2
    rotate=Matrix.Rotation(-math.pi/2,4,'X')
else:
    keep=all_meshes
    assert len(keep)==1
    rotate=Matrix.Rotation(math.pi/2,4,'Z')
# Apply only orientation and recenter the existing authored meshes; no new model generation.
data=[]
for o in keep:
    geom=o.data.copy()
    geom.transform(rotate @ o.matrix_world)
    if kind=='round' and o.name=='Object_9':
        # The original backing faces inward. Orient its existing polygons outward.
        bm=bmesh.new();bm.from_mesh(geom);bmesh.ops.reverse_faces(bm,faces=list(bm.faces));bm.to_mesh(geom);bm.free();geom.update()
    data.append((o.name,geom))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o,do_unlink=True)
verts=[v.co for _,g in data for v in g.vertices]
lo=Vector([min(v[i] for v in verts) for i in range(3)])
hi=Vector([max(v[i] for v in verts) for i in range(3)])
center=(lo+hi)/2
mat=bpy.data.materials.new('Editable matte blank')
mat.use_nodes=True
p=mat.node_tree.nodes.get('Principled BSDF')
p.inputs['Base Color'].default_value=(0.72,0.72,0.72,1)
p.inputs['Roughness'].default_value=.82
for name,g in data:
    g.transform(Matrix.Translation(-center))
    g.materials.clear();g.materials.append(mat)
    o=bpy.data.objects.new(name,g);bpy.context.collection.objects.link(o)
bpy.ops.export_scene.gltf(filepath=dst,export_format='GLB',export_yup=True,export_animations=False)
print('RESULT',len(verts),(hi-lo),os.stat(dst).st_size)
