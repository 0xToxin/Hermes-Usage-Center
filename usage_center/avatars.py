"""Prepare private, metadata-free 96px thumbnails from the local Hermes appearance files."""
import colorsys, io, json, os, re, sqlite3, tempfile
from PIL import Image, ImageOps, ImageChops
from ruamel.yaml import YAML
from .paths import DATA, HOME, STORE
DEST=DATA/'avatars'
MASKS=[(240,'0000f2'),(263,'6d28d9'),(337,'b0124f'),(0,'c40d0d'),(23,'a33f00'),(60,'f2f200'),(150,'00f279'),(180,'00f2f2')]

def fallback(name,profile,colors):
    meta={}
    f=profile/'profile.yaml'
    if f.is_file() and not f.is_symlink():
        meta=(YAML(typ='safe').load(f.read_bytes()) or {}).get('ui_meta',{}).get('hermes-bots',{})
    shape=re.fullmatch(r'orb:(\d{1,3})(:inv)?',str(meta.get('shape','')))
    index=2166136261; hue=0
    for ch in name:
        index=((index^ord(ch))*16777619)&0xffffffff
        hue=(hue*31+ord(ch))&0xffffffff
    index=30 if name in ('default','hermes') else index%256
    if shape and int(shape[1])<256:index=int(shape[1])
    color=meta.get('color') or colors.get(name,'')
    hue=240 if name=='default' else hue%360
    if re.fullmatch(r'#[a-fA-F0-9]{6}',color):
        hue=360*colorsys.rgb_to_hsv(*(x/255 for x in bytes.fromhex(color[1:])))[0]
    elif color.startswith('hsl('):hue=float(color[4:].split()[0])%360
    mask=min(MASKS,key=lambda m:abs((m[0]-hue+180)%360))[1]
    with Image.open(HOME/'hermes-agent/apps/desktop/src/assets/agent-avatars-sheet.avif') as sheet:
        size=sheet.width//16; x=index%16*size; y=index//16*size; inset=round(size*.033)
        cell=sheet.crop((x+inset,y+inset,x+size-inset,y+size-inset)).convert('RGB')
    if shape and shape[2]:cell=ImageOps.invert(cell)
    return ImageChops.lighter(cell,Image.new('RGB',cell.size,'#'+mask))

def thumbnail(name,profile,colors):
    image=None
    f=profile/'assets/avatar.png'
    if f.is_file() and not f.is_symlink() and not f.parent.is_symlink() and f.stat().st_size<=8388608:
        with Image.open(f) as src:
            if src.width*src.height<=16000000 and not (src.format=='PNG' and src.size==(160,160)):
                image=ImageOps.exif_transpose(src).convert('RGBA')
    if image is None:image=fallback(name,profile,colors)
    im=ImageOps.fit(image,(96,96),method=Image.Resampling.LANCZOS)
    im.info.clear()
    out=io.BytesIO();im.save(out,format='PNG');return out.getvalue()

def sync():
    os.umask(0o077)
    DEST.mkdir(exist_ok=True,mode=0o700)
    try:colors=json.loads(json.loads((HOME/'ui-preferences.json').read_bytes())['values']['hermes.desktop.profileColors'])
    except (KeyError,TypeError,OSError,ValueError):colors={}
    with sqlite3.connect(STORE.as_uri()+'?mode=ro',uri=True) as db:
        profiles=db.execute('SELECT name FROM profiles WHERE active=1').fetchall()
    for name, in profiles:
        if not re.fullmatch('[A-Za-z0-9_-][A-Za-z0-9_.-]*',name):continue
        profile=HOME if name=='default' else HOME/'profiles'/name
        if not profile.is_dir() or profile.is_symlink():continue
        try:raw=thumbnail(name,profile,colors)
        except Exception:continue
        out=DEST/(name+'.png')
        if not out.is_file() or out.read_bytes()!=raw:
            with tempfile.NamedTemporaryFile(dir=DEST,delete=False) as f:f.write(raw)
            os.replace(f.name,out)
