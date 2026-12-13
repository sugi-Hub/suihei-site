import math, random
W,H=400,866
def f(v): return f"{v:.1f}"

DEFS='''
<filter id="stone" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".06 .22" numOctaves="4" seed="2" result="t"/>
 <feDiffuseLighting in="t" surfaceScale="2.2" lighting-color="#c8d2ff" result="l"><feDistantLight azimuth="-35" elevation="40"/></feDiffuseLighting>
 <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.25" k2="0" k3="0" k4="0" result="m"/>
 <feComposite in="m" in2="SourceAlpha" operator="in"/>
</filter>
<filter id="roof" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".5 .09" numOctaves="3" seed="5" result="t"/>
 <feDiffuseLighting in="t" surfaceScale="1.6" lighting-color="#b9c6ff" result="l"><feDistantLight azimuth="-40" elevation="35"/></feDiffuseLighting>
 <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.3" k2="0" k3="0" k4="0" result="m"/>
 <feComposite in="m" in2="SourceAlpha" operator="in"/>
</filter>
<filter id="grass" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
 <feTurbulence type="fractalNoise" baseFrequency=".9 .25" numOctaves="3" seed="9" result="t"/>
 <feDiffuseLighting in="t" surfaceScale="3" lighting-color="#8f9cc8" result="l"><feDistantLight azimuth="-60" elevation="30"/></feDiffuseLighting>
 <feComposite in="SourceGraphic" in2="l" operator="arithmetic" k1="1.2" k2="0" k3="0" k4="0" result="m"/>
 <feComposite in="m" in2="SourceAlpha" operator="in"/>
</filter>
<filter id="cloud" x="-30%" y="-80%" width="160%" height="260%">
 <feTurbulence type="fractalNoise" baseFrequency=".018 .05" numOctaves="5" seed="11" result="t"/>
 <feDisplacementMap in="SourceGraphic" in2="t" scale="40" result="d"/><feGaussianBlur in="d" stdDeviation="3"/>
</filter>
<filter id="soft"><feGaussianBlur stdDeviation="1.2"/></filter>
<filter id="soft3"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="bl8" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
<radialGradient id="moon" cx=".42" cy=".4"><stop offset="0" stop-color="#fbf8ec"/><stop offset=".8" stop-color="#e9e2cc"/><stop offset="1" stop-color="#cfc8b0"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="rgba(220,228,255,.42)"/><stop offset=".3" stop-color="rgba(170,190,240,.14)"/><stop offset="1" stop-color="rgba(170,190,240,0)"/></radialGradient>
<linearGradient id="win" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffd890"/><stop offset=".6" stop-color="#f0a040"/><stop offset="1" stop-color="#b35a18"/></linearGradient>
<radialGradient id="wglow"><stop offset="0" stop-color="rgba(255,170,70,.35)"/><stop offset="1" stop-color="rgba(255,170,70,0)"/></radialGradient>
<linearGradient id="cyl" x1="0" x2="1"><stop offset="0" stop-color="#1a1b24"/><stop offset=".55" stop-color="#2e3040"/><stop offset=".85" stop-color="#4a4e66"/><stop offset="1" stop-color="#3a3d52"/></linearGradient>
<linearGradient id="cylR" x1="0" x2="1"><stop offset="0" stop-color="#14151d"/><stop offset=".6" stop-color="#262838"/><stop offset=".88" stop-color="#3e4260"/><stop offset="1" stop-color="#30334a"/></linearGradient>
<radialGradient id="inner" cx=".5" cy=".8" r=".9"><stop offset="0" stop-color="#ffcf80"/><stop offset=".5" stop-color="#b8682a"/><stop offset="1" stop-color="#3a1a08"/></radialGradient>
'''

def sky(c0,c1,c2,mx,my):
    return f'''<defs><radialGradient id="sky" cx="{mx/W:.2f}" cy="{my/H:.2f}" r="1.1"><stop offset="0" stop-color="{c0}"/><stop offset=".35" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></radialGradient></defs>
<rect x="-50" y="-50" width="500" height="966" fill="url(#sky)"/>'''

def stars(n,ymax,seed=3):
    random.seed(seed);s='<g fill="#fff">'
    for _ in range(n):
        s+=f'<circle cx="{f(random.uniform(0,W))}" cy="{f(random.uniform(0,ymax))}" r="{f(random.choice([.35,.45,.5,.7,.9]))}" opacity="{random.uniform(.25,.9):.2f}"/>'
    return s+'</g>'

def moon(x,y,r):
    return f'''<circle cx="{x}" cy="{y}" r="{r*5}" fill="url(#halo)"/><circle cx="{x}" cy="{y}" r="{r}" fill="url(#moon)"/>
<g fill="#b8b29c" opacity=".28" filter="url(#soft)"><circle cx="{x-r*.3}" cy="{y-r*.25}" r="{r*.22}"/><circle cx="{x+r*.3}" cy="{y+r*.3}" r="{r*.15}"/><circle cx="{x+r*.15}" cy="{y-r*.4}" r="{r*.1}"/><circle cx="{x-r*.1}" cy="{y+r*.35}" r="{r*.12}"/></g>'''

def clouds(lst,col="#2a2f45",op=.8):
    s=f'<g filter="url(#cloud)" fill="{col}" opacity="{op}">'
    for (x,y,rx,ry) in lst: s+=f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}"/>'
    return s+'</g>'

def pines(x0,x1,base,h,col,seed,step=14,filt=""):
    random.seed(seed);s=f'<g fill="{col}" {filt}>'
    x=x0
    while x<x1:
        hh=h*random.uniform(.6,1.3);w=hh*.34;pts=[]
        n=7
        for i in range(n+1):
            t=i/n;yy=base-hh*(1-t);ww=w*t*(1+.25*((i%2)))
            pts.append((x-ww/2,yy))
        pts2=[(2*x-px,py) for px,py in reversed(pts)]
        s+='<path d="M'+' L'.join(f"{f(px)} {f(py)}" for px,py in pts+pts2)+f' L{f(x)} {base+4}Z"/>'
        x+=step*random.uniform(.6,1.4)
    return s+'</g>'

def branch(x,y,ang,ln,depth,w,col):
    if depth==0 or ln<3: return ""
    bend=random.uniform(-.25,.25)
    mx=x+math.cos(ang+bend)*ln*.5; my=y-math.sin(ang+bend)*ln*.5
    x2=x+math.cos(ang)*ln; y2=y-math.sin(ang)*ln
    s=f'<path d="M{f(x)} {f(y)}Q{f(mx)} {f(my)} {f(x2)} {f(y2)}" stroke-width="{f(w)}"/>'
    n=2 if depth>3 else random.choice([2,2,3])
    for i in range(n):
        da=random.uniform(-.55,.55)+(i-(n-1)/2)*.55
        s+=branch(x2,y2,ang+da,ln*random.uniform(.6,.8),depth-1,max(.4,w*.62),col)
    return s
def tree(x,y,ang,ln,depth,w,col="#07070b",seed=1,filt=""):
    random.seed(seed)
    return f'<g stroke="{col}" fill="none" stroke-linecap="round" {filt}>'+branch(x,y,ang,ln,depth,w,col)+'</g>'

def win(x,y,w,h,lit,arch=True):
    top=f"V{y+w*.5}a{w/2} {w/2} 0 0 1 {w} 0" if arch else f"V{y}h{w}"
    d=f"M{x} {y+h}{top}V{y+h}Z"
    s=""
    if lit: s+=f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w*2.2}" ry="{h*1.2}" fill="url(#wglow)"/>'
    s+=f'<path d="{d}" fill="{"url(#win)" if lit else "#0c0d14"}"/>'
    if not lit: s+=f'<path d="{d}" fill="none" stroke="rgba(150,165,220,.18)" stroke-width=".8"/>'
    s+=f'<path d="M{x+w/2} {y+1}V{y+h}M{x} {y+h*.5}H{x+w}" stroke="#0a0a0e" stroke-width="{w*.11:.1f}"/>'
    s+=f'<rect x="{x-1.5}" y="{y+h}" width="{w+3}" height="2.2" fill="#55597a"/>'  # sill
    return s

def mansion(seed=1,lean=0,litset=None):
    """canonical mansion, local coords x 0..300, base y=0. returns svg"""
    random.seed(seed)
    L=litset or {1,3,6,8,11,13}
    s=''
    # back roof masses
    s+='<path d="M30 -200L150 -292L270 -200Z" fill="#1e2030" filter="url(#roof)"/>'
    s+='<path d="M270 -200L150 -292L172 -300L300 -214Z" fill="#3a3f5c" filter="url(#roof)"/>'
    # chimneys
    for (x,y,h) in [(70,-262,44),(222,-280,52)]:
        s+=f'<rect x="{x}" y="{y}" width="14" height="{h}" fill="#2a2830" filter="url(#stone)"/><rect x="{x+10}" y="{y}" width="6" height="{h}" fill="#4a4a5e" filter="url(#stone)"/><rect x="{x-2}" y="{y-4}" width="20" height="5" fill="#3a3a48"/>'
    # main body
    s+='<rect x="40" y="-202" width="220" height="202" fill="#34343e" filter="url(#stone)"/>'
    s+='<path d="M260 -202L292 -214V-12L260 0Z" fill="#545872" filter="url(#stone)"/>'
    # cornice
    s+='<rect x="34" y="-206" width="230" height="6" fill="#4a4c62"/><path d="M264 -206L298 -218V-212L264 -200Z" fill="#7a809e"/>'
    # front gables
    s+='<path d="M196 -202L232 -250L268 -202Z" fill="#2c2d3a" filter="url(#stone)"/><path d="M192 -200L232 -254L272 -200" fill="none" stroke="#5c6284" stroke-width="3"/>'
    s+='<path d="M108 -202L150 -246L192 -202Z" fill="#2c2d3a" filter="url(#stone)"/><path d="M104 -200L150 -250L196 -200" fill="none" stroke="#5c6284" stroke-width="3"/>'
    # ridge cresting
    s+='<g fill="#0d0d12">'+''.join(f'<rect x="{x}" y="-300" width="1.4" height="9"/><circle cx="{x+.7}" cy="-301" r="1.3"/>' for x in range(128,172,5))+'</g>'
    # left round tower
    s+=f'<g transform="rotate({lean} 40 0)">'
    s+='<rect x="8" y="-262" width="64" height="262" fill="url(#cyl)"/><rect x="8" y="-262" width="64" height="262" fill="#000" opacity=".25" filter="url(#stone)"/>'
    s+='<path d="M2 -260Q40 -275 78 -260L40 -368Z" fill="url(#cylR)" filter="url(#roof)"/>'
    s+='<rect x="2" y="-264" width="76" height="6" fill="#4a4c62"/>'
    s+='<path d="M40 -368V-392" stroke="#0d0d12" stroke-width="2"/><circle cx="40" cy="-392" r="2" fill="#0d0d12"/><path d="M40 -386l10 3-10 3" fill="#0d0d12"/>'
    s+=win(30,-236,18,40,1 in L)+win(30,-160,18,40,2 in L)+win(30,-86,18,40,3 in L)
    s+='</g>'
    # windows main
    k=4
    for y in (-176,-104):
        for x in (88,124,160,196,232):
            if y==-104 and x in (124,160,196): continue
            s+=win(x,y,16,40,k in L);k+=1
    s+=win(141,-236,18,28,k in L);k+=1
    s+=win(223,-238,18,28,k in L);k+=1
    # porch
    s+='<rect x="118" y="-90" width="64" height="90" fill="#24242e" filter="url(#stone)"/>'
    s+='<path d="M110 -88L150 -114L190 -88Z" fill="#2a2c3c" filter="url(#roof)"/><path d="M106 -86L150 -116L194 -86" stroke="#6a7096" stroke-width="2.5" fill="none"/>'
    for x in (116,178): s+=f'<rect x="{x}" y="-88" width="6" height="88" fill="#3c3e50"/><rect x="{x+4}" y="-88" width="2" height="88" fill="#6a6e88"/>'
    s+='<path d="M132 0V-52a18 18 0 0 1 36 0V0Z" fill="url(#inner)" id="door"/>'
    s+='<path d="M132 0V-52a18 18 0 0 1 18-18V0Z" fill="#2a1609"/><path d="M150 -70a18 18 0 0 1 18 18V0H150Z" fill="#3a200e"/>'
    s+='<path d="M141 -2V-58M159 -2V-58" stroke="#1a0c04" stroke-width="1"/><circle cx="146" cy="-32" r="2" fill="#a08040"/><circle cx="154" cy="-32" r="2" fill="#a08040"/>'
    for x in (108,192):
        s+=f'<circle cx="{x}" cy="-58" r="16" fill="url(#wglow)"/><rect x="{x-3.5}" y="-64" width="7" height="11" fill="url(#win)"/><rect x="{x-4.5}" y="-66" width="9" height="2.5" fill="#111"/>'
    # steps
    s+='<rect x="114" y="0" width="72" height="5" fill="#3a3c4c"/><rect x="106" y="5" width="88" height="5" fill="#30323f"/>'
    # ivy / weathering streaks
    random.seed(seed+5)
    s+='<g fill="#0a0f0c" opacity=".85" filter="url(#soft)">'
    for _ in range(70):
        x=random.uniform(40,100);y=random.uniform(-150,0)
        if y< -150+ (x-40)*1.4: continue
        s+=f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(random.uniform(1.4,3.4))}"/>'
    s+='</g>'
    s+='<g stroke="#000" opacity=".25" filter="url(#soft)">'+''.join(f'<path d="M{x} -200v{random.randint(20,60)}" stroke-width="{random.uniform(1,3):.1f}"/>' for x in random.sample(range(50,255),9))+'</g>'
    return s

def place(svg,x,y,sc):
    return f'<g transform="translate({x} {y}) scale({sc})">{svg}</g>'

def ground(y,col="#14161f",h=400):
    return f'<rect x="-50" y="{y}" width="500" height="{h}" fill="{col}" filter="url(#grass)"/>'

def fence(y,sc=1,gap=None,col="#050508"):
    s=f'<g fill="{col}">'
    s+=f'<rect x="-10" y="{y}" width="420" height="{2.5*sc}"/><rect x="-10" y="{y+26*sc}" width="420" height="{2.5*sc}"/>'
    x=-10
    while x<410:
        if not(gap and gap[0]<x<gap[1]):
            s+=f'<rect x="{x}" y="{y-14*sc}" width="{2*sc}" height="{62*sc}"/><path d="M{x-1.6*sc} {y-14*sc}l{2.6*sc} {-7*sc} {2.6*sc} {7*sc}z"/>'
        x+=10*sc
    return s+'</g>'

def wrap(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{DEFS}</defs>{body}</svg>'

# ============ 1 正面・霧の館 ============
def s1():
    b=sky("#3c4668","#171c30","#05060c",335,215)+stars(160,420)+moon(335,215,17)
    b+=clouds([(240,250,110,10),(120,190,90,8),(350,300,80,7)],"#262b40",.75)
    b+=pines(-20,420,560,90,"#10131e",3,12,'filter="url(#soft)"')
    b+=ground(556,"#11131b")
    b+=place(mansion(1),50,560,1.0)
    b+=tree(-10,720,math.pi/2-.2,120,8,13,seed=4)+tree(410,720,math.pi/2+.25,110,8,12,seed=8)
    b+=f'<path d="M180 572L220 572L290 866H110Z" fill="#1c1e28" filter="url(#stone)"/>'
    b+=fence(720,1.2,(120,280))
    return wrap(b)

# ============ 2 丘の上を見上げる ============
def s2():
    b=sky("#4a4a6e","#1d1d34","#06050c",70,230)+stars(200,500,5)+moon(70,230,15)
    b+=clouds([(220,270,160,14),(300,330,120,10),(120,360,100,9)],"#2e2c46",.85)
    b+='<path d="M-50 620Q120 470 200 462Q290 470 450 600V866H-50Z" fill="#12121b" filter="url(#grass)"/>'
    b+=place(mansion(2,lean=-2,litset={1,4,8,11}),107,468,.62)
    b+=tree(330,560,math.pi/2+.2,50,7,5,seed=12,filt='filter="url(#soft)"')
    b+='<path d="M196 470Q170 560 220 620T150 866H250Q300 700 250 620T206 470Z" fill="#20202c" filter="url(#stone)"/>'
    for i,(x,y) in enumerate([(180,560),(236,600),(176,680),(262,740)]):
        s=1+i*.35
        b+=f'<circle cx="{x}" cy="{y-10*s}" r="{14*s}" fill="url(#wglow)"/><rect x="{x-1*s}" y="{y-6*s}" width="{2*s}" height="{16*s}" fill="#08080c"/><rect x="{x-3*s}" y="{y-12*s}" width="{6*s}" height="{7*s}" fill="url(#win)"/>'
    b+=tree(-60,866,math.pi/2-.05,170,9,20,seed=21)
    return wrap(b)

# ============ 3 鉄門越し ============
def s3():
    b=sky("#3a4466","#161a2e","#05060b",300,330)+stars(140,380,7)+moon(300,330,16)
    b+=clouds([(150,240,130,10),(320,380,90,8)],"#242a40",.7)
    b+=pines(-20,420,600,100,"#0e111b",9,12,'filter="url(#soft)"')
    b+=ground(596,"#101219")
    b+=place(mansion(3,litset={1,2,5,9,12}),95,604,.7)
    b+='<path d="M190 612L210 612L260 866H140Z" fill="#191b24" filter="url(#stone)"/>'
    # big foreground gate (soft focus)
    g='<g fill="#030305" filter="url(#soft3)">'
    g+='<rect x="-20" y="250" width="70" height="700"/><rect x="350" y="250" width="70" height="700"/>'
    g+='<rect x="-30" y="236" width="90" height="20"/><rect x="340" y="236" width="90" height="20"/><circle cx="15" cy="226" r="18"/><circle cx="385" cy="226" r="18"/>'
    # open gate leaves angled
    for side in (0,1):
        x0=50 if side==0 else 350
        d=1 if side==0 else -1
        for k in range(6):
            x=x0+d*(6+k*9)
            g+=f'<rect x="{x-1.6}" y="{300+k*6}" width="3.2" height="{560-k*12}"/><path d="M{x-4} {300+k*6}l4 -12 4 12z"/>'
        g+=f'<path d="M{x0} 330L{x0+d*60} 360" stroke="#030305" stroke-width="5"/><path d="M{x0} 700L{x0+d*60} 690" stroke="#030305" stroke-width="5"/>'
        g+=f'<path d="M{x0+d*10} 520q{d*20}-30 {d*40} 0q-{d*20} 30 -{d*40} 0z" fill="none" stroke="#030305" stroke-width="3"/>'
    g+='<path d="M50 290Q200 190 350 290" stroke="#030305" stroke-width="7" fill="none"/><path d="M50 310Q200 215 350 310" stroke="#030305" stroke-width="3" fill="none"/>'
    g+='</g>'
    b+=g
    b+='<rect x="-50" y="820" width="500" height="60" fill="#050507" filter="url(#soft3)"/>'
    return wrap(b)

# ============ 4 湖畔の館（反射は後処理） ============
def s4():
    b=sky("#3e4a70","#181e34","#05060c",325,225)+stars(150,380,9)+moon(325,225,16)
    b+=clouds([(200,270,140,9),(80,200,80,7)],"#252b42",.75)
    b+=pines(-20,420,520,80,"#0f121c",11,11,'filter="url(#soft)"')
    b+='<path d="M-50 520H450V540H-50Z" fill="#0d0f16"/>'
    b+=place(mansion(4,litset={1,3,4,7,10,13}),87.5,522,.75)
    b+=pines(-40,70,540,140,"#08090f",12,16)+pines(330,450,540,150,"#08090f",13,16)
    b+='<rect x="-50" y="536" width="500" height="8" fill="#0b0c12"/>'
    return wrap(b)   # water below y=544 added in post

# ============ 5 森の小道の奥 ============
def s5():
    b=sky("#34405e","#141a2c","#04050a",250,220)+stars(100,300,13)+moon(250,220,13)
    b+=pines(-20,420,520,110,"#151a28",21,10,'filter="url(#soft3)"')
    b+=ground(512,"#10121a")
    b+=place(mansion(5,lean=1.5,litset={1,6,8,12,13}),117.5,522,.55)
    b+=pines(-20,150,560,170,"#0c0e16",22,14,'filter="url(#soft)"')+pines(250,420,560,170,"#0c0e16",23,14,'filter="url(#soft)"')
    b+='<path d="M190 524L210 524L330 866H70Z" fill="#171922" filter="url(#stone)"/>'
    # tall foreground trunks
    for (x,w) in [(-10,46),(52,18),(340,22),(372,50)]:
        b+=f'<rect x="{x}" y="0" width="{w}" height="900" fill="#050508"/>'
        b+=f'<rect x="{x+w*.6}" y="0" width="{w*.4:.1f}" height="900" fill="#1a1d2c" opacity=".5" filter="url(#soft3)"/>'
    b+=tree(30,300,math.pi/2-.6,90,7,7,seed=31)+tree(380,260,math.pi/2+.6,90,7,7,seed=32)
    b+=tree(30,120,math.pi/2-.3,90,7,6,seed=33)+tree(380,140,math.pi/2+.4,80,7,6,seed=34)
    for i,(x,y) in enumerate([(176,600),(226,640),(150,720)]):
        s=1+i*.4
        b+=f'<circle cx="{x}" cy="{y-10*s}" r="{14*s}" fill="url(#wglow)"/><rect x="{x-1*s}" y="{y-6*s}" width="{2*s}" height="{18*s}" fill="#08080c"/><rect x="{x-3*s}" y="{y-12*s}" width="{6*s}" height="{7*s}" fill="url(#win)"/>'
    return wrap(b)

for i,fn in enumerate([s1,s2,s3,s4,s5],1):
    open(f"/home/claude/real/s{i}.svg","w").write(fn())
print("svg ok")

# ======== 左右対称の館（1番の右側を左にも） ========
def mansion_sym(door=True):
    s=''
    # 左右の翼（2階建て）
    for side in (0,1):
        M=(lambda x:x) if side==0 else (lambda x:300-x)
        xs=lambda *v: [M(x) for x in v]
        a,b=sorted(xs(-58,10))
        s+=f'<rect x="{a}" y="-150" width="{b-a}" height="150" fill="{"#30303a" if side==0 else "#3a3b48"}" filter="url(#stone)"/>'
        p=[(-66,-150),(-44,-186),(10,-186),(10,-150)]
        d="M"+" L".join(f"{M(x)} {y}" for x,y in p)+"Z"
        s+=f'<path d="{d}" fill="{"#1c1e2c" if side==0 else "#2e3350"}" filter="url(#roof)"/>'
        s+=f'<path d="M{M(-68)} -148L{M(-45)} -188H{M(10)}" fill="none" stroke="#5c6284" stroke-width="2.4"/>'
        ca,cb=sorted(xs(-64,10))
        s+=f'<rect x="{ca}" y="-153" width="{cb-ca}" height="5" fill="#4a4c62"/>'
        cx=M(-30)-7
        s+=f'<rect x="{cx}" y="-210" width="14" height="30" fill="#2a2830" filter="url(#stone)"/><rect x="{cx+10}" y="-210" width="5" height="30" fill="#4a4a5e"/><rect x="{cx-2}" y="-214" width="19" height="5" fill="#3a3a48"/>'
        for (x,y,h,lit) in [(-46,-130,36,1),(-20,-130,36,0),(-46,-64,40,0),(-20,-64,40,1)]:
            xx=x if side==0 else 300-x-16
            s+=win(xx,y,16,h,lit)
    s+='<path d="M30 -200L150 -292L270 -200Z" fill="#1e2030" filter="url(#roof)"/>'
    s+='<path d="M270 -200L150 -292L172 -300L300 -214Z" fill="#3a3f5c" filter="url(#roof)"/>'
    s+='<path d="M30 -200L150 -292L128 -300L0 -214Z" fill="#181a26" filter="url(#roof)"/>'
    for x,y,h in [(64,-280,52),(222,-280,52)]:
        s+=f'<rect x="{x}" y="{y}" width="14" height="{h}" fill="#2a2830" filter="url(#stone)"/><rect x="{x+10}" y="{y}" width="6" height="{h}" fill="#4a4a5e" filter="url(#stone)"/><rect x="{x-2}" y="{y-4}" width="20" height="5" fill="#3a3a48"/>'
    s+='<rect x="40" y="-202" width="220" height="202" fill="#34343e" filter="url(#stone)"/>'
    s+='<path d="M260 -202L292 -214V-12L260 0Z" fill="#545872" filter="url(#stone)"/>'
    s+='<path d="M40 -202L8 -214V-12L40 0Z" fill="#23242e" filter="url(#stone)"/>'
    s+='<rect x="34" y="-206" width="232" height="6" fill="#4a4c62"/><path d="M264 -206L298 -218V-212L264 -200Z" fill="#7a809e"/><path d="M36 -206L2 -218V-212L36 -200Z" fill="#3a3c4e"/>'
    for (a,b,c) in [(32,68,104),(108,150,192),(196,232,268)]:
        top=-250 if a!=108 else -246
        s+=f'<path d="M{a} -202L{b} {top}L{c} -202Z" fill="#2c2d3a" filter="url(#stone)"/><path d="M{a-4} -200L{b} {top-4}L{c+4} -200" fill="none" stroke="#5c6284" stroke-width="3"/>'
    s+='<g fill="#0d0d12">'+''.join(f'<rect x="{x}" y="-300" width="1.4" height="9"/><circle cx="{x+.7}" cy="-301" r="1.3"/>' for x in range(128,173,5))+'</g>'
    # finials on gables
    for x,y in [(68,-254),(150,-250),(232,-254)]:
        s+=f'<path d="M{x} {y}V{y-14}" stroke="#0d0d12" stroke-width="1.6"/><circle cx="{x}" cy="{y-15}" r="1.6" fill="#0d0d12"/>'
    L={(50,-176),(234,-176),(142,-176),(88,-104),(196,-104),(59,-238),(141,-236),(223,-238)}
    for y in (-176,-104):
        for x in (50,88,142,196,234):
            if y==-104 and x==142: continue
            s+=win(x,y,16,40,(x,y) in L)
    s+=win(59,-238,18,28,1)+win(141,-236,18,28,1)+win(223,-238,18,28,1)
    s+='<rect x="118" y="-90" width="64" height="90" fill="#24242e" filter="url(#stone)"/>'
    s+='<path d="M110 -88L150 -114L190 -88Z" fill="#2a2c3c" filter="url(#roof)"/><path d="M106 -86L150 -116L194 -86" stroke="#6a7096" stroke-width="2.5" fill="none"/>'
    for x in (116,178): s+=f'<rect x="{x}" y="-88" width="6" height="88" fill="#3c3e50"/><rect x="{x+4}" y="-88" width="2" height="88" fill="#6a6e88"/>'
    if door:
        s+='<path d="M132 0V-52a18 18 0 0 1 36 0V0Z" fill="url(#inner)"/>'
        s+='<path d="M132 0V-52a18 18 0 0 1 18-18V0Z" fill="#2a1609"/><path d="M150 -70a18 18 0 0 1 18 18V0H150Z" fill="#3a200e"/>'
        s+='<path d="M141 -2V-58M159 -2V-58" stroke="#1a0c04" stroke-width="1"/><circle cx="146" cy="-32" r="2" fill="#a08040"/><circle cx="154" cy="-32" r="2" fill="#a08040"/>'
    else:
        s+='<path d="M132 0V-52a18 18 0 0 1 36 0V0Z" fill="#120a05"/>'
    for x in (108,192):
        s+=f'<circle cx="{x}" cy="-58" r="16" fill="url(#wglow)"/><rect x="{x-3.5}" y="-64" width="7" height="11" fill="url(#win)"/><rect x="{x-4.5}" y="-66" width="9" height="2.5" fill="#111"/>'
    s+='<rect x="114" y="0" width="72" height="5" fill="#3a3c4c"/><rect x="106" y="5" width="88" height="5" fill="#30323f"/>'
    random.seed(9)
    s+='<g stroke="#000" opacity=".22" filter="url(#soft)">'+''.join(f'<path d="M{x} -200v{random.randint(20,60)}" stroke-width="{random.uniform(1,3):.1f}"/><path d="M{300-x} -200v{random.randint(20,60)}" stroke-width="{random.uniform(1,3):.1f}"/>' for x in random.sample(range(44,140),5))+'</g>'
    return s

def s1sym(wide=False,door=True):
    x0,x1=(-400,800) if wide else (0,400)
    b=f'<defs><radialGradient id="sky" gradientUnits="userSpaceOnUse" cx="335" cy="215" r="900"><stop offset="0" stop-color="#3c4668"/><stop offset=".3" stop-color="#171c30"/><stop offset="1" stop-color="#05060c"/></radialGradient></defs><rect x="{x0-50}" y="-50" width="{x1-x0+100}" height="966" fill="url(#sky)"/>'
    random.seed(3);b+='<g fill="#fff">'
    for _ in range(int(160*(x1-x0)/400)):
        b+=f'<circle cx="{f(random.uniform(x0,x1))}" cy="{f(random.uniform(0,420))}" r="{f(random.choice([.35,.45,.5,.7,.9]))}" opacity="{random.uniform(.25,.9):.2f}"/>'
    b+='</g>'+moon(335,215,17)
    b+=clouds([(240,250,110,10),(120,190,90,8),(350,300,80,7),(-150,230,120,9),(620,200,110,9)],"#262b40",.75)
    b+=pines(x0-20,x1+20,560,90,"#10131e",3,12,'filter="url(#soft)"')
    b+=f'<rect x="{x0-50}" y="556" width="{x1-x0+100}" height="400" fill="#11131b" filter="url(#grass)"/>'
    b+=place(mansion_sym(door),50,560,1.0)
    b+=tree(-40,730,math.pi/2-.12,95,8,12,seed=4)+tree(440,730,math.pi/2+.15,90,8,11,seed=8)
    if wide: b+=tree(-230,740,math.pi/2-.1,130,8,14,seed=14)+tree(640,740,math.pi/2+.1,125,8,14,seed=15)
    b+='<path d="M180 572L220 572L290 866H110Z" fill="#1c1e28" filter="url(#stone)"/>'
    s=f'<g fill="#050508">'
    y=720;sc=1.2;s+=f'<rect x="{x0-10}" y="{y}" width="{x1-x0+20}" height="{2.5*sc}"/><rect x="{x0-10}" y="{y+26*sc}" width="{x1-x0+20}" height="{2.5*sc}"/>'
    x=x0-10
    while x<x1+10:
        if not(120<x<280): s+=f'<rect x="{x}" y="{y-14*sc}" width="{2*sc}" height="{62*sc}"/><path d="M{x-1.6*sc} {y-14*sc}l{2.6*sc} {-7*sc} {2.6*sc} {7*sc}z"/>'
        x+=10*sc
    b+=s+'</g>'
    if wide:
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0} 0 {x1-x0} {H}" width="{x1-x0}" height="{H}"><defs>{DEFS}</defs>{b}</svg>'
    return wrap(b)
open("/home/claude/real/s6.svg","w").write(s1sym())
open("/home/claude/real/s7.svg","w").write(s1sym(wide=True,door=False))
