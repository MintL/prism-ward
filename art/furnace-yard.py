"""Rebuild the furnace yard GLB in a background Blender session."""
from pathlib import Path
import json
import math
import bpy
from mathutils import Vector

root = Path(__file__).resolve().parents[1]
layout = json.loads((root / "src/furnace-level.json").read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
palette = {
    "slate":"30383f", "iron":"252b30", "steel":"657078", "copper":"9a664b",
    "verdigris":"467472", "brick":"654439", "brick2":"825545", "soot":"2c2426",
    "stone":"a49c88", "pale":"b5ab94", "ash":"918b7d", "rim":"827968",
    "ember":"ff7024", "gold":"ffba54", "lava":"ae3218", "violet":"52435e"
}
materials = []
for name, color in palette.items():
    rgb = [int(color[n:n+2],16)/255 for n in (0,2,4)]
    linear = tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in rgb) + (1,)
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = linear
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = linear
    shader.inputs['Roughness'].default_value = .77
    if name in ('steel', 'iron', 'copper', 'verdigris'):
        shader.inputs['Metallic'].default_value = .38 if name == 'steel' else .23
        shader.inputs['Roughness'].default_value = .43 if name in ('copper', 'steel') else .61
    if name in ('ember','gold','lava'):
        shader.inputs['Emission Color'].default_value = linear
        shader.inputs['Emission Strength'].default_value = 1.8
    materials.append(mat)
verts, faces, colors = [], [], []
def solid(rings, color):
    base=len(verts); count=len(rings[0])
    for ring in rings:
        verts.extend((x,-z,y) for x,y,z in ring)
    local=[list(reversed(range(count)))]
    for j in range(len(rings)-1):
        for i in range(count):
            k=(i+1)%count
            local.append([j*count+i,j*count+k,(j+1)*count+k,(j+1)*count+i])
    local.append(list(range((len(rings)-1)*count,len(rings)*count)))
    faces.extend([base+i for i in f] for f in local)
    colors.extend([list(palette).index(color)]*len(local))

def box(x,y,z,w,h,d,c,bevel=.025):
    b=min(w/5,d/5,bevel); a=w/2; e=d/2
    outline=[(-a+b,e),(a-b,e),(a,e-b),(a,-e+b),(a-b,-e),(-a+b,-e),(-a,-e+b),(-a,e-b)]
    solid([[(x+i,Y,z+k) for i,k in outline] for Y in [y-h/2,y+h/2]],c)

def tube(start,end,radius,c,n=10,r2=None):
    a,b=Vector(start),Vector(end); axis=(b-a).normalized()
    u=axis.cross(Vector((1,0,0)) if abs(axis.x)<.8 else Vector((0,1,0))).normalized()
    v=axis.cross(u)
    rings=[]
    for p,r in [(a,radius),(b,radius if r2 is None else r2)]:
        rings.append([tuple(p+r*(math.cos(i*math.tau/n)*u+math.sin(i*math.tau/n)*v)) for i in range(n)])
    solid(rings,c)

def finish(name, elevation=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.shade_smooth()
    mesh.update()
    obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj)
    obj.location.z=elevation
    for m in materials: mesh.materials.append(m)
    for polygon,col in zip(mesh.polygons,colors): polygon.material_index=col
    # Restrict the bevel to rims and corners. Shallow turns around a pipe
    # keep their continuous cylindrical highlight.
    bevel = obj.modifiers.new('Cast and dressed edges', 'BEVEL')
    bevel.width = .025
    bevel.segments = 1
    bevel.angle_limit = math.radians(38)
    bevel.face_strength_mode = 'FSTR_AFFECTED'
    normals = obj.modifiers.new('Surface normals', 'WEIGHTED_NORMAL')
    normals.mode = 'FACE_AREA_WITH_ANGLE'
    normals.use_face_influence = True
    verts.clear(); faces.clear(); colors.clear()

# Continuous two-cell deck around two open furnace bays.
route=[(p['x'],p['z']) for p in layout['route']]
road=set()
for (x,z),(ex,ez) in zip(route,route[1:]):
    while True:
        road.update((x+i,z+j) for i in (0,1) for j in (0,1))
        if (x,z)==(ex,ez): break
        x+=(ex>x)-(ex<x); z+=(ez>z)-(ez<z)
pads={(s['x'],s['z']) for s in layout['sites']}
for x,z in sorted(road|pads):
    box(x,-.17,z,.998,.27,.998,'slate')
    box(x,-.045,z,.978,.09,.978,['stone','pale','ash'][(x*x+z*13)%3] if (x,z) in road else 'iron')
    if (x,z) in pads:
        continue
    exposed = {(dx,dz) for dx,dz in [(1,0),(-1,0),(0,1),(0,-1)]
               if (x+dx,z+dz) not in road|pads}
    for dx,dz in sorted(exposed):
        # End the transverse curb between its two returning side curbs.
        left = .08 if dz and (-1,0) in exposed else 0
        right = .08 if dz and (1,0) in exposed else 0
        box(x+dx*.465+(left-right)/2,.035,z+dz*.465,
            .07 if dx else .98-left-right,.08,.07 if dz else .98,'rim')
        if (x+z)%2==0:
            box(x+dx*.46,-.15,z+dz*.46,.15,.37,.15,'steel')
for z in [-3.5,.5,4.5]:
    for dz in [-.84,.84]:
        box(.45,-.43,z+dz,12.9,.26,.12,'iron')
    for x in [-4.6,-1.5,1.6,4.7]:
        box(x,-.68,z,.5,.24,1.92,'steel')
        box(x,-2.50,z,.48,3.40,1.15,'brick2')
        for d in [-.7,.7]:
            tube((x,-1.65,z+d),(x+1.23,-.47,z+d),.09,'iron',6)
            tube((x,-1.65,z+d),(x-1.23,-.47,z+d),.09,'iron',6)
finish('Cut stone causeway and iron bridge trestles')

# Refractory-lined hearth, clinker islands and bands of radiant heat below the deck.
box(0,-4.55,-.65,94,.8,15.3,'soot')
for z in [-1.6,2.55]:
    box(0,-3.96,z,12.6,.24,2.45,'lava')
    for i in range(34):
        x=-6+(i%17)*.72; offset=math.sin(i*19.1)*.19+(i//17-.5)*.8
        box(x,-3.81,z+offset,.34+(i%4)*.08,.10,.12+(i%3)*.07,['ember','brick','gold','soot'][i%4])
for z in [-6.0,7.2]:
    box(0,-2.15,z,64,4.1,.7,'brick')
    for row in range(6):
        for i in range(32):
            box(-18+i*1.17+(row%2)*.58,-3.74+row*.61,z-.36 if z>0 else z+.36,1.14,.58,.13,['brick','brick2','soot'][(i*3+row)%5%3])
for x in [-7.7,8.22]:
    box(x,-2.1,.675,1.4,4.2,12.34,'brick')
finish('Refractory shaft and clinker beds')

# Intake arch in individually cut voussoirs, with grate and warm recessed fire.
def arch(x,z,width,trim):
    r=width*.34; outer=r+.25; spring=.53
    box(x,-.24,z,width+.20,.42,1.38,'slate')
    box(x,.62,z-.49,width,1.24,.44,'soot')
    box(x,.46,z-.1,r*1.8,.85,.08,trim)
    for i in range(9):
        a=i*math.pi/9+.012; b=(i+1)*math.pi/9-.012
        crown = outer + (.12 if i == 4 else 0)
        profile=[(r,a),(crown,a),(crown,b),(r,b)]
        solid([[(x+rr*math.cos(t),spring+rr*math.sin(t),zz) for rr,t in profile] for zz in [z-.18,z+.27]],'rim' if i%2 else 'ash')
    for side in [-1,1]:
        box(x+side*(outer-.14),.28,z,.29,.56,.52,'slate')
    for i in [-2,-1,0,1,2]: box(x+i*r*.32,.4,z+.08,.055,.8,.075,'iron')
arch(-6,-4.85,2.65,'ember')
arch(6.5,3.12,2.28,'violet')
finish('Intake firebox and core vault')

# Pressure receivers, pipe flanges and a steam main fixed to the rear gallery.
box(0,-.17,-7.15,64,.34,3.30,'slate')
for x,z in [(-2,-6.7),(4.5,-6.7),(9.8,-3.2),(-10,1)]:
    box(x,.11,z,1.85,.22,1.85,'iron')
    for y,h,ra,rb,c in [(.22,.38,.53,.85,'verdigris'),(.60,.77,.85,.85,'verdigris'),(1.37,.46,.85,.48,'verdigris'),(1.83,.13,.48,.35,'copper')]:
        tube((x,y,z),(x,y+h,z),ra,c,24,rb)
    for y in [.65,1.35]: tube((x,y,z),(x,y+.10,z),.89,'copper',24)
    tube((x,1.96,z),(x,2.1,z),.31,'iron',20)
    # A bridge clamp spans the access lid. Six nuts secure the flange below.
    box(x,2.16,z,.76,.10,.13,'steel')
    for dx in [-.31,.31]:
        box(x+dx,2.06,z,.11,.14,.17,'iron')
    for i in range(6):
        angle = math.tau*i/6
        bx, bz = x+.83*math.cos(angle), z+.83*math.sin(angle)
        tube((bx,1.45,bz),(bx,1.51,bz),.058,'steel',6)
for x in [-13,-11,11.5,13.3]:
    tube((x,.02,-7.3),(x,3.75,-7.3),.53,'brick',10,.30)
    for y,r in [(.3,.55),(2.3,.44),(3.68,.37)]: tube((x,y,-7.3),(x,y+.16,-7.3),r,'iron')
for y,z in [(-.54,-5.42),(-.65,5.75),(-1.07,5.75)]:
    tube((-22,y,z),(22,y,z),.17,'verdigris',12)
    for x in range(-20,21,2):
        tube((x-.055,y,z),(x+.055,y,z),.214,'copper',12)
for x in [-3.5,-3.04]: tube((x,-3.6,-5.45),(x,.16,-5.45),.039,'steel')
for i in range(12): tube((-3.5,-3.5+i*.31,-5.45),(-3.04,-3.5+i*.31,-5.45),.035,'copper')
# Working galleries continue beyond the framing of the camera.
for side in [-1,1]:
    inner = 8.41 if side < 0 else 8.93
    width = 32-inner
    box(side*(inner+width/2),-.34,.65,width,.57,12.30,'slate')
    for i in range(10):
        for j in range(8):
            box(side*(inner+.495+i*.99),-.043,-4.73+j*1.53,.97,.07,1.51,
                ['iron','slate','ash'][(i*3+j)%7%2])
    # Broad iron plates carry the outer apron through the widest side pan.
    for i in range(4):
        for j in range(4):
            box(side*(inner+11.55+i*3.3),-.043,-3.97+j*3.06,3.28,.07,3.04,
                'iron' if (i+j)%2 else 'slate')
    for z in [-4.3,.7,4.7]:
        box(side*(inner-.71),-.06,z,.94,.14,.84,'steel')
        for dx in [-.29,.29]:
            tube((side*(inner-.71)+dx,.01,z),(side*(inner-.71)+dx,.13,z),.055,'copper',6)
# Low safety rails along machinery galleries; leave firing lanes open.
for z in [-5.7,6.85]:
    for x in range(-31,32,2):
        box(x,.20,z,.085,.48,.085,'iron')
    for y in [.21,.42]: tube((-32,y,z),(32,y,z),.036,'copper',8)
# Ash and dark clinker break the luminous floor into irregular hot channels.
for z in [-1.6,2.55]:
    for i in range(66):
        x=-6.1+(i%22)*.56+.16*math.sin(i*1.7)
        zz=z+(i//22-1)*.70+.3*math.sin(i*2.7)
        rad=.13+.14*(1+math.sin(i*1.3))
        tube((x,-3.83,zz),(x+.035,-3.73+.06*math.sin(i*1.7),zz),rad,'brick' if i%4==0 else 'soot',7,rad*.74)
# Tread marks follow the three long runs and their connectors.
for (x,z),(ex,ez) in zip(route,route[1:]):
    dx=(ex>x)-(ex<x); dz=(ez>z)-(ez<z)
    for offset in range(2,abs(ex-x)+abs(ez-z),4):
        cx=x+dx*offset; cz=z+dz*offset
        outline=[(-.11,-.16),(.15,0),(-.11,.16),(-.15,.10),(.01,0),(-.15,-.10)]
        solid([[(cx+dx*f-dz*r,y,cz+dz*f+dx*r) for f,r in reversed(outline)]
               for y in [.003,.015]],'rim')
finish('Pressure vessels flues mains and access ladder')

# The boiler roofs sit one storey below the intake. The steam main crosses
# above them on trestles, with sightlines through to the far wall.
boiler_level = -3.25
box(0,-7.65,-17,64,1,18,'soot')
box(0,-2.1,-8.38,64,10.06,.82,'brick')
box(0,.76,-13.45,64,.28,1.3,'slate')
for y,z,r,metal in [(1.77,-13.6,.32,'slate'),(1.15,-13.3,.19,'copper')]:
    tube((-32,y,z),(32,y,z),r,metal,16)
    for x in range(-30,31,3):
        tube((x-.08,y,z),(x+.08,y,z),r+.065,'steel',16)
for x in range(-30,31,6):
    box(x,-3.36,-13.5,1.08,7.68,1.38,'brick')
    box(x,.69,-13.5,1.56,.46,1.64,'slate')
    for dx in [-.54,.54]:
        box(x+dx,1.53,-13.55,.18,1.26,1.14,'iron')
        tube((x,-1.55,-13.2),(x+dx*4,.71,-13.2),.12,'slate',8)

# Cluster the flues and leave open bays between them to frame the far wall.
for x,z,stacks in [(-27,-18, [4,6]),(-17,-20, [3]),(-9,-18, [5.8,4.2]),
                   (1,-19.5, [3.4]),(9,-17.5, [6.2,5.3]),(20,-19, [3.5]),(29,-18, [5,4])]:
    box(x,-3.65,z,6.6,7.2,5.4,'brick')
    box(x,.02,z,6.9,.38,5.7,'slate')
    for j in range(-2,3):
        box(x+j*1.04,-1.52,z+2.72,.74,1.65,.14,'iron')
        box(x+j*1.04,-1.52,z+2.81,.35,1.27,.06,'lava')
    for i,h in enumerate(stacks):
        cx=x+(i-(len(stacks)-1)/2)*2.96
        tube((cx,.2,z),(cx,h,z),1.08,'brick',12,.71)
        for y,r in [(.23,1.19),(h*.58,.97),(h-.34,.81)]:
            tube((cx,y,z),(cx,y+.19,z),r,'iron',12)
        tube((cx,h,z),(cx,h+.26,z),.72,'brick2',12,.88)
        tube((cx,h+.26,z),(cx,h+.28,z),.69,'soot',12)
finish('North boiler hall flues and steam main', boiler_level)

back = -24.5
box(0,.15,back-1.0,64.8,14.8,1.9,'soot')
for bay in range(-7,8):
    x=bay*4.3
    # Deep brick bays sit between masonry piers with splayed feet.
    box(x,3.7,back,4.27,8.0,.62,'brick')
    for row in range(10):
        for j in range(4):
            w=1.02
            bx=x+(j-1.5)*1.05
            box(bx,1.30+row*.58,back+.35,w,.55,.13,
                ['brick','brick2','brick','soot'][(bay*7+row*3+j*j)%4])
    box(x-2.12,2.85,back+.51,.72,7.8,1.09,'slate',.10)
    box(x-2.12,.72,back+.76,.96,2.65,1.46,'iron',.16)
    for h in [1.95,4.65,6.45]:
        box(x-2.12,h,back+.57,.82,.16,1.22,'rim')
    # A ribbed recess breaks the brick face. Only the deep slit catches furnace light.
    box(x,3.72,back+.44,1.88,2.25,.25,'slate')
    box(x,3.77,back+.60,1.58,1.90,.12,'soot')
    for j in [-1,0,1]:
        box(x+j*.40,3.76,back+.68,.13,1.52,.07,'copper')
    box(x,2.65,back+.63,2.08,.16,.55,'steel')
    box(x,4.94,back+.62,2.13,.22,.52,'rim')
    for j in [-1,0,1]:
        box(x+j*1.12,8.08,back,.94,.75,.93,'slate')

    for j in [-1,1]:
        box(x+j*1.58,6.0,back+1.23,.07,.61,.07,'steel')
for h in [1.55,5.65]:
    box(0,h,back+.83,64.5,.19,1.18,'iron')
box(0,6.29,back+1.23,64,.074,.074,'copper')
box(0,7.67,back,65,.32,1.3,'rim')
finish('North furnace wall with buttresses and maintenance gallery', boiler_level)

# The near gallery rests on the lower works. Continue the facade sideways
# and the service floor towards the camera, well beyond its widest view.
box(0,-11.8,25,130,1.3,64,'slate')
box(0,-6.8,6.65,98,10.0,1.7,'brick')
for bay in range(-10,11):
    x=bay*3.85
    box(x,-7.0,7.53,3.8,8.35,.20,'brick2')
    box(x,-6.9,7.68,2.95,6.4,.22,'soot')
    box(x-1.82,-5.7,7.78,.51,11.3,.83,'slate',.08)
    box(x-1.82,-10.07,8.00,.91,2.15,1.30,'iron',.13)
    for h in [-2.7,-6.15,-9.6]:
        box(x-1.82,h,7.87,.67,.23,1.00,'rim')
    # Ribbed fire doors on the lower loading floor.
    for j in range(7):
        box(x,-8.4+j*.48,7.84,2.35,.43,.20,'iron' if j%2 else 'slate')
    box(x,-5.12,7.98,2.68,.22,.52,'copper')
    if bay%2==0:
        tube((x+.86,-10.8,9.05),(x+.86,-.52,9.05),.21,'verdigris',12)
        for h in [-9.7,-7.2,-4.7,-2.2]:
            tube((x+.86,h,9.05),(x+.86,h+.13,9.05),.26,'copper',12)
            box(x+.86,h+.06,8.37,.15,.09,1.32,'iron')

    for j in [-1,1]:
        tube((x+j*1.35,-4.12,7.57),(x+j*1.35,-3.47,8.48),.075,'iron',6)
        box(x+j*1.47,-2.98,8.52,.055,.59,.055,'copper')
box(0,-3.35,8.04,80.85,.24,1.18,'steel')
for h in [-2.72,-2.98]:
    tube((-40,h,8.52),(40,h,8.52),.032,'copper',8)
for z in [12,16,24,32]:
    box(0,-10.93,z,96,.38,3.7,'iron')
    for x in range(-40,41,4):
        box(x,-10.71,z,3.96,.14,3.62,'slate')
        box(x,-10.61,z+1.36,3.98,.09,.10,'steel')
for x in [-17,-10,9,17]:
    for z in [14,27]:
        box(x,-9.63,z,3.2,2.38,4.35,'brick')
        box(x,-8.36,z,3.45,.30,4.60,'iron')
        tube((x,-8.15,z),(x,-6.9,z),.64,'verdigris',10,.48)
finish('Lower works retaining facade pipe drops and freight galleries')

bpy.ops.export_scene.gltf(filepath=str(root/'src/assets/furnace-yard.glb'), export_format='GLB', export_yup=True, export_apply=True)
