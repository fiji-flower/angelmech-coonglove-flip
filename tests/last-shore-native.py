import os,sys,ctypes as c,json,pathlib
from PIL import Image
os.environ['EGL_PLATFORM']='surfaceless'
E=c.CDLL('libEGL.so.1'); G=c.CDLL('libGLESv2.so.2')
I=c.c_int; U=c.c_uint; F=c.c_float; P=c.c_void_p; B=c.c_ubyte
def fn(lib,n,r,*args):
 f=getattr(lib,n);f.restype=r;f.argtypes=list(args);return f
get=fn(E,'eglGetDisplay',P,P);init=fn(E,'eglInitialize',U,P,c.POINTER(I),c.POINTER(I));choose=fn(E,'eglChooseConfig',U,P,c.POINTER(I),c.POINTER(P),I,c.POINTER(I));bind=fn(E,'eglBindAPI',U,U)
d=get(None);a,b=I(),I();assert init(d,c.byref(a),c.byref(b));assert bind(0x30A0)
attrs=(I*15)(0x3033,1,0x3040,4,0x3024,8,0x3023,8,0x3022,8,0x3021,8,0x3025,24,0x3038);cfg=P();n=I();assert choose(d,attrs,c.byref(cfg),1,c.byref(n)) and n.value
W,H=1200,780
surf=fn(E,'eglCreatePbufferSurface',P,P,P,c.POINTER(I))(d,cfg,(I*5)(0x3057,W,0x3056,H,0x3038))
ctx=fn(E,'eglCreateContext',P,P,P,P,c.POINTER(I))(d,cfg,None,(I*3)(0x3098,2,0x3038));assert fn(E,'eglMakeCurrent',U,P,P,P,P)(d,surf,surf,ctx)
src=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True)
def gl(n,r,*a):return fn(G,'gl'+n,r,*a)
create=gl('CreateShader',U,U);source=gl('ShaderSource',None,U,I,c.POINTER(c.c_char_p),c.POINTER(I));compile=gl('CompileShader',None,U);si=gl('GetShaderiv',None,U,U,c.POINTER(I));sl=gl('GetShaderInfoLog',None,U,I,c.POINTER(I),c.c_char_p)
prog=gl('CreateProgram',U)();attach=gl('AttachShader',None,U,U)
for kind,filename in [(35633,'vert.glsl'),(35632,'frag.glsl')]:
 s=create(kind);sdata=(src/filename).read_bytes();p=c.c_char_p(sdata);source(s,1,c.byref(p),None);compile(s);ok=I();si(s,35713,c.byref(ok))
 if not ok.value:
  buf=c.create_string_buffer(16000);sl(s,len(buf),None,buf);raise RuntimeError(buf.value.decode())
 attach(prog,s)
gl('LinkProgram',None,U)(prog);ok=I();gl('GetProgramiv',None,U,U,c.POINTER(I))(prog,35714,c.byref(ok));assert ok.value;gl('UseProgram',None,U)(prog);print('Native GLES2 shaders linked',flush=True)
attr=gl('GetAttribLocation',I,U,c.c_char_p);ul=gl('GetUniformLocation',I,U,c.c_char_p)
attrib=[(attr(prog,n.encode()),size,off) for n,size,off in [('aP',3,0),('aN',3,12),('aC',3,24),('aE',1,36),('aT',2,40)]]
enable=gl('Enable',None,U);disable=gl('Disable',None,U);dm=gl('DepthMask',None,B);gl('DepthFunc',None,U)(515);gl('ClearColor',None,F,F,F,F)(0,0,0,0);gl('Viewport',None,I,I,I,I)(0,0,W,H);gl('BlendFuncSeparate',None,U,U,U,U)(770,771,1,771)
vp=gl('VertexAttribPointer',None,U,I,U,B,I,P);ena=gl('EnableVertexAttribArray',None,U)
for i,_,_ in attrib:
 if i>=0:ena(i)
gen=gl('GenBuffers',None,I,c.POINTER(U));bb=gl('BindBuffer',None,U,U);bd=gl('BufferData',None,U,c.c_size_t,P,U);gt=gl('GenTextures',None,I,c.POINTER(U));bt=gl('BindTexture',None,U,U);ti=gl('TexImage2D',None,U,I,I,I,I,I,U,U,P);tp=gl('TexParameteri',None,U,U,I)
bufs={};texs={};locations={};draw=gl('DrawArrays',None,U,I,I);error=gl('GetError',U)
gl('ActiveTexture',None,U)(33984)
def buffer(i):
 if i not in bufs:
  k=U();gen(1,c.byref(k));bb(34962,k);data=(src/('b'+str(i))).read_bytes();bd(34962,len(data),c.c_char_p(data),35044);bufs[i]=k
 bb(34962,bufs[i])
def texture(t):
 if t is None:t=[-1,1,1]
 i,w,h=t
 if i not in texs:
  k=U();gt(1,c.byref(k));bt(3553,k);data=(src/('t'+str(i))).read_bytes() if i!=-1 else b'\xff'*4
  ti(3553,0,6408,w,h,0,6408,5121,c.c_char_p(data))
  for name,val in [(10241,9729),(10240,9729),(10242,33071),(10243,33071)]:tp(3553,name,val)
  texs[i]=k
 bt(3553,texs[i])
u1f=gl('Uniform1f',None,I,F);u1i=gl('Uniform1i',None,I,I);u3f=gl('Uniform3f',None,I,F,F,F);u4f=gl('Uniform4f',None,I,F,F,F,F);umat=gl('UniformMatrix4fv',None,I,I,B,c.POINTER(F));uvs={n:gl('Uniform'+str(n)+'fv',None,I,I,c.POINTER(F)) for n in [2,3,4]}
def setu(name,v):
 if name not in locations:locations[name]=ul(prog,name.encode())
 loc=locations[name]
 if loc<0:return
 typ,*arg=v
 if typ=='uniform1f':u1f(loc,arg[0])
 elif typ=='uniform1i':u1i(loc,arg[0])
 elif typ=='uniform3f':u3f(loc,*arg)
 elif typ=='uniform4f':u4f(loc,*arg)
 elif typ=='uniformMatrix4fv':umat(loc,1,0,(F*len(arg[1]))(*arg[1]))
 else:
  n=int(typ[7]);data=arg[0];uvs[n](loc,len(data)//n,(F*len(data))(*data))
for file in sorted(src.glob('*.json')):
 records=json.loads(file.read_text());dm(1);enable(2929);disable(3042);gl('Clear',None,U)(16384|256);last={}
 for r in records:
  buffer(r['b']);texture(r['tex'])
  (enable if r['depth'] else disable)(2929);(enable if r['blend'] else disable)(3042);dm(r['mask'])
  for name,v in r['u'].items():
   if last.get(name)!=v:setu(name,v)
  last=r['u']
  for i,size,off in attrib:
   if i>=0:vp(i,size,5126,0,48,P(off))
  draw(4,0,r['count'])
 pix=(B*(W*H*4))();gl('ReadPixels',None,I,I,I,I,U,U,P)(0,0,W,H,6408,5121,c.cast(pix,P));im=Image.frombytes('RGBA',(W,H),bytes(pix)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB');im.save(out/(file.stem+'.jpg'),quality=93);print(file.stem,hex(error()),flush=True)
