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
(build/'three.cjs').write_text(three,encoding='utf8')
# The campus is a sequence of complete scripts, including the shared floor plan.
campus = ('base', 'campus-finishes', 'college', 'facade', 'architecture', 'roof')
base = '\n'.join(text(src / (part + '.js')) for part in campus) + '\nfinishCampus();\n'

scene = base + 'const vehiclesData=' + text(build/'vehicles-web.json') + ';\n'
scene += 'const treeset=' + text(build/'trees-web.json') + ';\n'
scene += 'const shuttleData=' + text(build/'shuttle-web.json') + ';\n\n'
scene += 'const mapData=' + text(assets/'data.json') + ';\n'
for part in ('traffic', 'city', 'drains', 'region'):
    scene += text(src/(part+'.js')) + '\n'
scene += 'const coachParts=' + text(build/'rickshaw-web.json') + ';\n'
for part in ('rickshaw', 'access', 'bikes', 'gate', 'portal', 'courtyard'):
    scene += text(src/(part+'.js')) + '\n'
scene += text(src/'acembed.js').replace('AC_BYTES',text(build/'AC-web.b64'))

viewer = text(src/'viewer.js')
for name in ('lod', 'optimize', 'controls', 'water', 'motor', 'headlights', 'handling', 'porsche', 'drive'):
    viewer = viewer.replace('/*'+name+'*/', text(src/(name+'.js')))
viewer = viewer.replace('CANAL_DATA', text(assets/'canal.json'))
viewer = viewer.replace('DRIVE_EDGES', text(assets/'edges.json')).replace('/*MODEL*/', scene)
drive = text(src/'drive.html').replace('DRIVE_TYPE', encode('BarlowCondensed-SemiBoldItalic.ttf'))
drive = drive.replace('DRIVE_LICENSE', text(assets/'Barlow-OFL.txt')).replace('DRIVE_POSTER',encode('night-930.webp'))
html = text(src/'ui.html').replace('<!--drive-->',drive)
html += '\n<script>'+three+'</script>\n<script>\n'+viewer+'</script></body></html>'
offline = html.replace('CAR_ASSET',text(assets/'930.json')).replace('DRIVE_PACK','null')
(build/'updated.html').write_text(offline,encoding='utf-8',newline='\n')
(build/'hosted.html').write_text(html.replace('CAR_ASSET','null'),encoding='utf-8',newline='\n')
