import base64, re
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
drive_base = text(src/'drive.html').replace('DRIVE_LICENSE', '\n'.join(text(assets/file) for file in ('Barlow-OFL.txt','Montserrat-OFL.txt','Marker-LICENSE.txt')))
media_tokens = [
    ('DRIVE_TYPE_SRC', 'BarlowCondensed-SemiBoldItalic.ttf', 'font/ttf'),
    ('CITY_FACE_SRC', 'montserrat.woff2', 'font/woff2'),
    ('BRUSH_FACE_SRC', 'marker.woff2', 'font/woff2'),
    ('ENTRY_SCENE_SRC', 'madani-evening.webp', 'image/webp'),
    ('TURBO_THUMB_SRC', 'turbo-thumb.webp', 'image/webp'),
    ('DUKE_THUMB_SRC', 'duke-thumb.webp', 'image/webp'),
    ('CAR_SCENE_SRC', 'select-porsche.webp', 'image/webp'),
    ('BIKE_SCENE_SRC', 'select-ktm.webp', 'image/webp'),
    ('GATE_VIEW_SRC', 'select-bitumin.webp', 'image/webp'),
    ('NORTH_VIEW_SRC', 'select-lblock.webp', 'image/webp'),
]
crest_b64 = base64.b64encode((P('seo')/'crest.png').read_bytes()).decode('ascii')

# Offline single-file viewer keeps all assets and scripts inline.
drive_offline = drive_base
for token, file, mime in media_tokens:
    drive_offline = drive_offline.replace(token, f'data:{mime};base64,{encode(file)}')
html_offline = text(src/'ui.html').replace('<!--hosted-head-->', '<link rel="icon" href="data:,">').replace('CREST_SRC', f'data:image/png;base64,{crest_b64}').replace('<!--drive-->', drive_offline)
html_offline += '\n<script>'+three+'</script>\n<script>\n'+viewer+'</script></body></html>'
offline = html_offline.replace('DUKE_SAMPLES',text(assets/'duke.json')).replace('ROAD_PACK','null').replace('CAR_ASSET',text(assets/'930.json')).replace('DRIVE_PACK','null').replace('BIKE_PACK',"'"+encode('ktm.glb')+"'")
(build/'updated.html').write_text(offline,encoding='utf-8',newline='\n')

# Hosted web build keeps index.html tiny (~26 KB) for instant indexing and fast paint,
# serving CSS, Three.js, the 3D world bundle, and media assets as external cacheable files.
hosted_head = '''<link rel="canonical" href="https://mdanikhasan-me.github.io/UIU-3D/">
<link rel="alternate" hreflang="en" href="https://mdanikhasan-me.github.io/UIU-3D/">
<link rel="alternate" hreflang="x-default" href="https://mdanikhasan-me.github.io/UIU-3D/">
<link rel="author" href="https://mdanikhasan.com/about/">
<link rel="sitemap" type="application/xml" title="Sitemap" href="https://mdanikhasan-me.github.io/UIU-3D/sitemap.xml">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<link rel="icon" type="image/png" sizes="48x48" href="favicon-48.png">
<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<link rel="preload" as="image" href="media/madani-evening.webp">
<link rel="stylesheet" href="APP_STYLE">
<meta property="og:type" content="website">
<meta property="og:site_name" content="UIU 3D">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="UIU 3D — United International University Campus in 3D, Dhaka">
<meta property="og:description" content="Explore United International University (UIU) and United City in 3D in your browser. 1:1 Dhaka world with 112 views, day/night, 78 vehicles, and driving.">
<meta property="og:url" content="https://mdanikhasan-me.github.io/UIU-3D/">
<meta property="og:image" content="https://mdanikhasan-me.github.io/UIU-3D/og-image.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="UIU 3D anime-style 1:1 model of United International University, Masjid Al Mustafa, and Madani Avenue in Dhaka">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@mdanikhasan_me">
<meta name="twitter:creator" content="@mdanikhasan_me">
<meta name="twitter:title" content="UIU 3D — United International University Campus in 3D, Dhaka">
<meta name="twitter:description" content="Explore United International University (UIU) and United City in 3D in your browser. 1:1 Dhaka world with 112 views, day/night, 78 vehicles, and driving.">
<meta name="twitter:image" content="https://mdanikhasan-me.github.io/UIU-3D/og-image.jpg">
<meta name="twitter:image:alt" content="UIU 3D anime-style 1:1 model of United International University, Masjid Al Mustafa, and Madani Avenue in Dhaka">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Person","@id":"https://mdanikhasan.com/#person","name":"MD Anik Hasan","alternateName":["Anik Hasan","Md. Anik Hasan","Sawlper","mdanikhasan-me"],"jobTitle":"Software Developer","url":"https://mdanikhasan.com/about/","sameAs":["https://mdanikhasan.com/","https://github.com/mdanikhasan-me","https://sketchfab.com/mdanikhasan","https://www.linkedin.com/in/mdanikhasan-me/","https://x.com/mdanikhasan_me","https://www.youtube.com/@mdanikhasan_me"]},{"@type":"WebSite","@id":"https://mdanikhasan-me.github.io/UIU-3D/#website","name":"UIU 3D","alternateName":["UIU Campus in 3D","United City Live","United International University 3D"],"url":"https://mdanikhasan-me.github.io/UIU-3D/","inLanguage":"en","author":{"@id":"https://mdanikhasan.com/#person"}},{"@type":["WebApplication","VideoGame"],"@id":"https://mdanikhasan-me.github.io/UIU-3D/#app","name":"UIU 3D — United International University Campus in 3D","alternateName":["UIU 3D","UIU Campus in 3D","United City Live","United International University 3D Map"],"url":"https://mdanikhasan-me.github.io/UIU-3D/","description":"Interactive 1:1 anime-style 3D open world of United International University (UIU) and United City along Madani Avenue, Badda, Dhaka. Walk, fly, and drive through campus, Masjid Al Mustafa, United Medical College Hospital, Courtside, 112 views, day and night lighting, and 78 Bangladeshi traffic vehicles in your browser.","image":{"@type":"ImageObject","url":"https://mdanikhasan-me.github.io/UIU-3D/og-image.jpg","width":1200,"height":630},"screenshot":["https://mdanikhasan-me.github.io/UIU-3D/og-image.jpg","https://mdanikhasan-me.github.io/UIU-3D/previews/campus-night.png","https://mdanikhasan-me.github.io/UIU-3D/previews/madani-avenue.png","https://mdanikhasan-me.github.io/UIU-3D/previews/porsche-day.png","https://mdanikhasan-me.github.io/UIU-3D/previews/ktm-rider.png"],"applicationCategory":"GameApplication","genre":["3D Campus Map","Open World","Driving Simulator"],"gamePlatform":"Web browser","operatingSystem":"Any","browserRequirements":"Requires JavaScript and WebGL","inLanguage":"en","isAccessibleForFree":true,"codeRepository":"https://github.com/mdanikhasan-me/UIU-3D","sameAs":["https://mdanikhasan.com/work/uiu-3d/","https://github.com/mdanikhasan-me/UIU-3D","https://github.com/mdanikhasan-me/UIU-3D-Packs","https://sketchfab.com/mdanikhasan"],"author":{"@id":"https://mdanikhasan.com/#person"},"creator":{"@id":"https://mdanikhasan.com/#person"},"about":{"@type":"CollegeOrUniversity","name":"United International University","alternateName":"UIU","url":"https://www.uiu.ac.bd/","address":{"@type":"PostalAddress","streetAddress":"United City, Madani Avenue","addressLocality":"Dhaka","postalCode":"1212","addressCountry":"BD"}},"spatialCoverage":{"@type":"Place","name":"United City, Madani Avenue, Dhaka","geo":{"@type":"GeoCoordinates","latitude":23.7979,"longitude":90.4497}}},{"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"MD Anik Hasan","item":"https://mdanikhasan.com/"},{"@type":"ListItem","position":2,"name":"UIU 3D Guide","item":"https://mdanikhasan.com/work/uiu-3d/"},{"@type":"ListItem","position":3,"name":"UIU 3D","item":"https://mdanikhasan-me.github.io/UIU-3D/"}]}]}</script>'''

drive_hosted = drive_base
for token, file, _ in media_tokens:
    drive_hosted = drive_hosted.replace(token, f'media/{file}')
html_hosted = text(src/'ui.html').replace('<!--hosted-head-->', hosted_head).replace('CREST_SRC', 'media/crest.png').replace('<!--drive-->', drive_hosted)
styles = []
def strip_style(match):
    styles.append(match.group(1))
    return ''
html_hosted = re.sub(r'<style>([\s\S]*?)</style>', strip_style, html_hosted)
html_hosted += '\n<script src="THREE_SCRIPT"></script>\n<script src="WORLD_SCRIPT"></script></body></html>'
(build/'app-hosted.css').write_text('\n'.join(styles),encoding='utf-8',newline='\n')
(build/'hosted.html').write_text(html_hosted,encoding='utf-8',newline='\n')
(build/'three-hosted.js').write_text(three,encoding='utf-8',newline='\n')
(build/'world-hosted.js').write_text(viewer.replace('DUKE_SAMPLES','null').replace('CAR_ASSET','null'),encoding='utf-8',newline='\n')
