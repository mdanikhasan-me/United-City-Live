"""Run Blender in background with the supplied Low-Poly_Tree_Collection_01_blend.blend.
blender -b --disable-autoexec <collection.blend> -P scripts/export-trees.py
"""
from pathlib import Path
import bpy, json
from mathutils import Vector
ids=[48,50,51,52,53,57,59,65,67,68,69,70,71,77,79,81,82,83,84,100,108,111,121,122,133,134,139,143,192,193,197,199]
result={}
for tree in ids:
 obj=bpy.data.objects[str(tree)]
 me=obj.data
 me.calc_loop_triangles()
 points=[obj.matrix_world@v.co for v in me.vertices]
 h=max(v.z for v in points)-min(v.z for v in points)
 bottom=min(v.z for v in points)
 base=[v for v in points if v.z<bottom+.025*h]
 center=sum(base,Vector())/len(base)
 center.z=bottom
 faces=[];verts=[];lookup={}
 for tri in me.loop_triangles:
  leaf=int(sum(me.uv_layers.active.data[i].uv.y for i in tri.loops)<3*.85)
  for v in tri.vertices:
   pt=(points[v]-center)/h
   item=tuple(round(q*10000) for q in (-pt.x,pt.z,pt.y))+(leaf,)
   if item not in lookup:
    lookup[item]=len(lookup)
    verts.extend(item)
   faces.append(lookup[item])
 assert len(faces)==len(me.loop_triangles)*3 and {0,1}==set(verts[3::4])
 result[str(tree)]=[verts,faces]
Path('assets/lowtree.json').write_text(json.dumps(result,separators=(',',':')))
print(len(result),'indexed models',sum(len(i)//3 for v,i in result.values()),'triangles')
print([(i.name,i.filepath) for i in bpy.data.images])
