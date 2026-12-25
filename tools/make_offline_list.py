# Rebuilds lab/offline-list.js: every file the gallery needs, plus the CDN modules the pages import. Run after adding or updating an experiment:
#   python E:/webExperiments/lab/tools/make_offline_list.py
import os,re,json,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
L='E:/webExperiments/lab/'; J='https://cdn.jsdelivr.net'; T=J+'/npm/three@0.170.0/'
SKIP=re.compile(r'(^|/)(\.|_headers|_redirects|sw\.js|offline|thumb_old|og\.png|card\.html)|\.md$|^gearguys/tex/|^thumbs/|^tools/|^previews-')
files=[];size=0;seen={};todo=set();fonts=set();skies=set()
H='https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/'
for d,ds,fs in os.walk(L):
    ds[:]=[x for x in ds if not x.startswith('.')]
    for f in fs:
        r=os.path.relpath(os.path.join(d,f),L).replace(os.sep,'/')
        if SKIP.search(r): continue
        size+=os.path.getsize(L+r); files.append(urllib.parse.quote(re.sub(r'(^|/)index\.html$',r'\1',r)) or './')
        if r.endswith(('.html','.js')):
            s=open(L+r,encoding='utf-8',errors='replace').read()
            todo|={T+'examples/jsm/'+m for m in re.findall(r"three/addons/([\w/.-]+\.js)",s)}
            todo|={m for m in re.findall(r"https://cdn\.jsdelivr\.net/npm/[^\s\"'`)<>\\\\]+",s) if not m.endswith('/')}
            if 'polyhaven' in s: skies|={H+n+'_1k.hdr' for n in re.findall(r"'([a-z0-9]+(?:_[a-z0-9]+)+)'",' '.join(l for l in s.split('\n') if 'const SKIES' in l or 'hdr' in l.lower()))}|set(re.findall(re.escape(H)+r'[a-z0-9_]+\.hdr',s))
            fonts|={m.replace('&amp;','&') for m in re.findall(r"https://fonts\.googleapis\.com/css2\?[^\s\"'`)<>\\\\]+",s)}
def get(u): return u,urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read()
while todo:
    with ThreadPoolExecutor(8) as p: got=list(p.map(get,todo))
    todo=set()
    for u,b in got:
        seen[u]=len(b)
        for m in re.findall(r"(?:from|import)\s*\(?[\"']([^\"']+)[\"']",b.decode('utf-8','replace')):
            if m=='three': m=T+'build/three.module.js'
            elif m.startswith('three/addons/'): m=T+'examples/jsm/'+m[13:]
            elif m[0] not in './h': continue
            todo.add(urllib.parse.urljoin(u,m))
    todo={u for u in todo if u.startswith(J)}-set(seen)
size+=sum(seen.values()); fonts={f for f in fonts if not f.endswith('=')}
for u in sorted(skies): size+=int(urllib.request.urlopen(urllib.request.Request(u,method='HEAD',headers={'User-Agent':'Mozilla/5.0'}),timeout=30).headers['Content-Length'])
out={'mb':round(size/1e6),'files':sorted(files),'cdn':sorted(seen)+sorted(skies)+sorted(fonts)}
open(L+'offline-list.js','w',encoding='utf-8',newline='\n').write('// Made by E:/webExperiments/lab/tools/make_offline_list.py. Run it again after changing experiments.\nwindow.OFFLINE = '+json.dumps(out,indent=0)+';\n')
print(len(files),'files,',len(seen),'modules,',len(skies),'skies,',len(fonts),'fonts,',out['mb'],'MB')
