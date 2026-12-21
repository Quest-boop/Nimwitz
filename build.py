"""Bundle a network-independent Nimwitz.html with no runtime build step."""
from pathlib import Path
from base64 import b64encode
import re
root = Path(__file__).parent
def read(filename):
    return (root/filename).read_text()
def embed_font(m):
    data = b64encode((root/'vendor'/m[1]).read_bytes()).decode()
    return 'data:font/woff2;base64,' + data
css = re.sub(r'vendor/([\w.-]+\.woff2)', embed_font, read('ui.css'))
doc = read('page.html').replace('<!--CSS-->', '<style>'+css+'</style>')
scripts = ['three.min.js','world.js','models.js','figures.js','items.js','wilds.js','bots.js','sim.js','net.js','map.js','audio.js','fx.js','ui.js','main.js']
js = '\n'.join('<script>\n'+read(s).replace('</script','<\\/script')+'\n</script>' for s in scripts)
license_text = read('vendor/three-LICENSE')+'\n'+read('vendor/font-LICENSE')
doc = doc.replace('<!--JS-->',js+'\n<!--\n'+license_text+'-->')
(root/'Nimwitz.html').write_text(doc)
print(f'Wrote Nimwitz.html ({len(doc):,} characters)')
