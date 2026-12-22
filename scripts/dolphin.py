# Run node scripts/dolphin.mjs, then run this script in Blender background mode.
# Rest geometry is shared with the web viewer. Export one periodic motion only.
import bpy, json, math
from pathlib import Path
from mathutils import Matrix, Quaternion, Vector
from math import sin, cos, tau
base=Path(__file__).resolve().parent.parent
qa=base/'.qa'
data=json.loads((qa/'dolphin.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.frame_start=1
scene.frame_end=24
scene.render.fps=24
conv=Matrix.Rotation(math.pi/2,4,'X')
def xyz(v):return conv@Vector(v)
verts=data['positions']
faces=data['indices']
mesh=bpy.data.meshes.new('Lagenorhynchus cruciger')
mesh.from_pydata([xyz(verts[i:i+3]) for i in range(0,len(verts),3)],[],[faces[i:i+3] for i in range(0,len(faces),3)])
mesh.update()
mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
animal=bpy.data.objects.new('Kum saati yunusu',mesh)
scene.collection.objects.link(animal)
arm=bpy.data.armatures.new('Pelagos')
rig=bpy.data.objects.new('Yunus iskeleti',arm)
scene.collection.objects.link(rig)
rig.show_in_front=True
arm.display_type='STICK'
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
names=['Gövde','Bel','Kuyruk.01','Kuyruk.02','Kuyruk yüzgeci','Göğüs.L','Göğüs.R','Lop.L','Lop.R']
knots=[-1.62,-.24,.28,.75,1.17,1.62]
levels=[.032,.02,-.003,-.022,-.042,-.042]
for i,name in enumerate(names):
 b=arm.edit_bones.new(name)
 if i<5:
  b.head=xyz([knots[i],levels[i],0])
  b.tail=xyz([knots[i+1],levels[i+1],0])
  if i:
   b.parent=arm.edit_bones[names[i-1]]
   b.use_connect=True
 elif i<7:
  side=1 if i==5 else -1
  b.head=xyz([-.68,-.06,side*.2])
  b.tail=xyz([-.293,-.387,side*.74])
  b.parent=arm.edit_bones[names[0]]
 else:
  side=1 if i==7 else -1
  b.head=xyz([1.298,-.043,side*.103])
  b.tail=xyz([1.614,-.002,side*.616])
  b.parent=arm.edit_bones[names[4]]
bpy.ops.object.mode_set(mode='OBJECT')
groups=[animal.vertex_groups.new(name=name) for name in names]
def ramp(a,b,x):
 u=min(1,max(0,(x-a)/(b-a)))
 return u*u*(3-2*u)
def weights(x,y,z):
 if x>1.04 and abs(z)>.108:
  return 4,7 if z>0 else 8,ramp(.108,.537,abs(z))
 if x<0 and abs(z)>.27:
  return 0,5 if z>0 else 6,ramp(.27,.54,abs(z))
 for j,k in enumerate(knots[1:5]):
  if x<k+.19:return j,j+1,ramp(k-.19,k+.19,x)
 return 4,4,0
for i in range(len(mesh.vertices)):
 a,b,s=weights(*verts[i*3:i*3+3])
 groups[a].add([i],1-s,'REPLACE')
 if s>0:groups[b].add([i],s,'REPLACE')
mod=animal.modifiers.new('Swim','ARMATURE')
mod.object=rig
# Rotate each joint about a transverse axis. Reverse the pitch of the flukes
# after each stroke and allow the pectorals to roll independently.
for j in range(25):
 angle=tau*j/24
 a=angle+.17*sin(angle+.46)
 angles=[.021*sin(a),.079*sin(a-.61),.146*sin(a-1.23),.192*sin(a-1.95),
         .53*sin(a-3.89),.138*cos(a-.63),-.115*cos(a-.2),.134*sin(a-3.48),-.134*sin(a-3.48)]
 for i,name in enumerate(names):
  p=rig.pose.bones[name]
  axis=(0,-1,0) if i<5 else (1,0,0)
  local=p.bone.matrix_local.to_3x3().inverted()@Vector(axis)
  p.rotation_mode='QUATERNION'
  p.rotation_quaternion=Quaternion(local,angles[i])
  p.keyframe_insert(data_path='rotation_quaternion',frame=j+1)
bakes=[]
for frame in range(1,26):
 scene.frame_set(frame)
 baked=[]
 for name in names:
  p=rig.pose.bones[name]
  skin=conv.inverted()@p.matrix@p.bone.matrix_local.inverted()@conv
  baked.extend([round(x,5) for x in [*skin.translation,*skin.to_quaternion()]])
 bakes.append(baked)
assert max(abs(x-y) for x,y in zip(bakes[0],bakes[-1]))<.0001
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(qa/'Pelagos-Yunus.blend'),compress=True)
(base/'src/swim.ts').write_text('// Generated with Blender by scripts/dolphin.py. XYZ translation, WXYZ quaternion.\nexport const cycle='+json.dumps(bakes[:-1],separators=(',',':'))+'\n',encoding='utf8')
print('Animated',len(mesh.vertices),'vertices',len(groups),'bones',len(bakes)-1,'frames')
