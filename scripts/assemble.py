import base64
from pathlib import Path as P

src, assets, build = P('src'), P('assets'), P('.build')

def text(path):
    return path.read_text(encoding='utf-8')

def encode(name):
    return base64.b64encode((assets / name).read_bytes()).decode('ascii')

three = text(P('vendor/three-r128.min.js'))
# Three r128 queries uniforms immediately, forcing ANGLE to finish one program
# before it can start linking the next. Defer only during the warmup compile.
needle='const p=h.getUniforms(),m=Cr.seqWithValue(p.seq,u);'
assert three.count(needle)==1,'Check shader warmup against the updated Three.js version'
three=three.replace(needle,'if(f.deferUniforms)return h;'+needle)
# r128 otherwise rebinds every attribute of every InstancedMesh on every
# draw. This scene has a fixed set of pools. Give each pool a VAO within
# the existing geometry/program cache. Preserve disposal and the no-VAO
# path, and invalidate when either instance buffer is replaced.
# The release also looks up the obsolete .program field while sorting
# opaque objects. Sort on the linked program to avoid resending all of
# the light and shadow uniforms between compatible draws.
for old,new in [
    # Only district geometry opts in. Keep layout invalidation for every
    # other mesh (including the KTM sleeve index), updated instance buffers,
    # and the original WebGL 1 path without VAOs.
    ('_=function(t,e){const n=c.attributes,i=t.attributes;',
     '_=!(y.fixedLayout&&c.attributesNum&&c.index===x)&&function(t,e){const n=c.attributes,i=t.attributes;'),
    ('const a=i.render.frame,o=t.geometry,l=e.get(t,o);',
     'const o=t.geometry,l=e.get(t,o),a=l.fixedVertices?(l.rideData?l.rideData.version:0):i.render.frame;'),
    # Sampler unit numbers for r128 shadow arrays are stable between draws.
    # Always bind the live texture, only skip an identical uniform value.
    ('function br(t,e,n){const i=e.length,r=Ui(n,i);t.uniform1iv(this.addr,r);',
     'function br(t,e,n){const i=e.length,r=Ui(n,i);if(!Hi(this.cache,r)){t.uniform1iv(this.addr,r);this.cache=r.slice()}'),
    # Reuse the view/normal matrices on consecutive world-space batches.
    # New pass, camera, program, local model or material always refreshes.
    ('y.setValue(pt,"modelViewMatrix",i.modelViewMatrix),y.setValue(pt,"normalMatrix",i.normalMatrix),y.setValue(pt,"modelMatrix",i.matrixWorld),p}',
     '(g||!i.worldSpaceBatch||!c.lastWorld)&&(y.setValue(pt,"modelViewMatrix",i.modelViewMatrix),y.setValue(pt,"normalMatrix",i.normalMatrix),y.setValue(pt,"modelMatrix",i.matrixWorld)),c.lastWorld=i.worldSpaceBatch,p}'),
    # The batcher has already folded these static matrices into each
    # instance. All other meshes use the original Three.js transform.
    ('t.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,t.matrixWorld),t.normalMatrix.getNormalMatrix(t.modelViewMatrix),t.isImmediateRenderObject',
     't.worldSpaceBatch?(t.modelViewMatrix.copy(n.matrixWorldInverse),t.normalMatrix.setFromMatrix4(n.matrixWorldInverse)):'
     '(t.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,t.matrixWorld),t.normalMatrix.getNormalMatrix(t.modelViewMatrix)),t.isImmediateRenderObject'),
    # The scene has a single directional shadow and a shared set of fixed
    # lamps. Like the light colours these only need uploading on a camera
    # or program switch, independently of the material's textures.
    ('M.directionalLightShadows.needsUpdate=T,',
     'M.directionalLightShadows.needsUpdate=T,M.directionalShadowMatrix.needsUpdate=T,'
     'M.siteLights&&(M.siteLights.needsUpdate=T),'),
    ('program:u.program||s', 'program:u.currentProgram||s'),
    ('h.program=u.program||s', 'h.program=u.currentProgram||s'),
    # Positive identity transforms are guaranteed only for the district
    # pools baked into world space. Other objects can still be mirrored.
    ('const a=r.isMesh&&r.matrixWorld.determinant()<0,o=It(t,e,i,r);',
     'const a=r.isMesh&&!r.worldSpaceBatch&&r.matrixWorld.determinant()<0,o=It(t,e,i,r);'),
    # Consecutive instances with a shared material already have the same
    # program, state and world matrices. Only reuse it for a single camera,
    # within the current pass, with no uniform, clipping or version change.
    ('function It(t,e,n,i){!0!==e.isScene&&(e=k),J.resetTextureUnits();',
     'function It(t,e,n,i){if(i.worldSpaceBatch&&S===t&&n.id===w&&!n.uniformsNeedUpdate&&!O){'
     'const c=Z.get(n);if(c.lastWorld&&c.instancing&&n.version===c.__version&&'
     'c.receiveShadow===i.receiveShadow&&c.currentProgram)return c.currentProgram}'
     '!0!==e.isScene&&(e=k),J.resetTextureUnits();'),
    # A numeric key gives every instance its own pair of VAOs without
    # building and hashing a string on each draw.
    ('function(e,n,r){const a=!0===r.wireframe;let l=o[e.id]',
     'function(e,n,r,pool){const a=pool+Number(!0===r.wireframe);let l=o[e.id]'),
    ('return h}(y,u,l);c!==e', 'return h}(y,u,l,r.isInstancedMesh?2*(r.id+1):0);c!==e'),
    ('!0===r.isInstancedMesh&&(_=!0),null!==x',
     '!0===r.isInstancedMesh&&(!a||c.matrix!==r.instanceMatrix||c.tint!==r.instanceColor)&&'
     '(c.matrix=r.instanceMatrix,c.tint=r.instanceColor,_=!0),null!==x')
]:
    assert three.count(old)==1, 'Recheck the instanced VAO cache for this Three.js version'
    three=three.replace(old,new)
(build/'three.cjs').write_text(three,encoding='utf8')
# The campus is a sequence of complete scripts, including the shared floor plan.
campus = ('base', 'campus-finishes', 'college', 'facade', 'architecture', 'roof')
base = '\n'.join(text(src / (part + '.js')) for part in campus) + '\nfinishCampus();\n'

scene = '/* traffic-microsim, lane change adaptation\n'+text(assets/'traffic-MIT.txt')+'*/\n'+base
scene += 'const treeset=' + text(build/'trees-web.json') + ';\n'
scene += 'const mapData=' + text(assets/'data.json') + ';\n'
for part in ('traffic', 'terrain', 'city', 'drains', 'region'):
    scene += text(src/(part+'.js')) + '\n'
for part in ('access', 'bikes', 'gate', 'portal', 'courtyard', 'district', 'frontage', 'landmarks'):
    scene += text(src/(part+'.js')) + '\n'
scene += 'finish();\n'
scene = scene.replace('/*dispatch*/', text(src/'dispatch.js')).replace('DHAKA_CATALOG', text(assets/'dhaka.json'))
assert scene.count('PROJECT_ART') == 1
scene = scene.replace('PROJECT_ART', encode('avenue-projects.webp'))

twin = text(src/'twin.js')
viewer = text(src/'viewer.js').replace('/*porsche*/', twin+'\n/*porsche*/')
for name in ('sky', 'bloom', 'foliage', 'optimize', 'controls', 'water', 'motor', 'fleet', 'activity', 'grove', 'headlights', 'handling', 'porsche', 'duke', 'drive', 'radar'):
    viewer = viewer.replace('/*'+name+'*/', text(src/(name+'.js')))
viewer = viewer.replace('CANAL_DATA', text(assets/'canal.json')).replace('COMMUTER_MESH', text(assets/'commuter.json'))
# Include traffic in both pages. Standalone .bin requests can be intercepted
# by desktop download managers before the browser can read them.
viewer = viewer.replace('FLEET_PACK', "'"+encode('dhaka.bin')+"'")
viewer = viewer.replace('CLOUD_VOLUME', base64.b64encode((build/'clouds.bin').read_bytes()).decode('ascii'))
viewer = viewer.replace('DRIVE_EDGES', text(assets/'edges.json')).replace('/*MODEL*/', scene)
drive = text(src/'drive.html').replace('DRIVE_TYPE', encode('BarlowCondensed-SemiBoldItalic.ttf'))
drive = drive.replace('DRIVE_LICENSE', '\n'.join(text(assets/file) for file in ('Barlow-OFL.txt','Montserrat-OFL.txt','Marker-LICENSE.txt')))
for token, file in [('CITY_FACE','montserrat.woff2'),('BRUSH_FACE','marker.woff2'),
                    ('ENTRY_SCENE','madani-evening.webp'),('TURBO_THUMB','turbo-thumb.webp'),('DUKE_THUMB','duke-thumb.webp'),('CAR_SCENE','select-porsche.webp'),('BIKE_SCENE','select-ktm.webp'),
                    ('GATE_VIEW','select-bitumin.webp'),('NORTH_VIEW','select-lblock.webp')]:
    drive = drive.replace(token,encode(file))
html = text(src/'ui.html').replace('<!--drive-->',drive)
html += '\n<script>'+three+'</script>\n<script>\n'+viewer+'</script></body></html>'
offline = html.replace('DUKE_SAMPLES',text(assets/'duke.json')).replace('ROAD_PACK','null').replace('CAR_ASSET',text(assets/'930.json')).replace('DRIVE_PACK','null').replace('BIKE_PACK',"'"+encode('ktm.glb')+"'")
(build/'updated.html').write_text(offline,encoding='utf-8',newline='\n')
(build/'hosted.html').write_text(html.replace('DUKE_SAMPLES','null').replace('CAR_ASSET','null'),encoding='utf-8',newline='\n')
