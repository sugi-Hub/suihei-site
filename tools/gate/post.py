import cv2, numpy as np, sys
rng=np.random.default_rng(1)
def fbm(h,w,scale,oct=5,seed=0):
    r=np.random.default_rng(seed);acc=np.zeros((h,w),np.float32);amp=1;tot=0
    for o in range(oct):
        sh=max(2,int(h/scale*2**o));sw=max(2,int(w/scale*2**o))
        n=r.random((sh,sw)).astype(np.float32)
        acc+=cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)*amp;tot+=amp;amp*=.5
    return acc/tot
def band(h,w,y0,y1,soft):
    y=np.arange(h,dtype=np.float32)[:,None]
    m=np.clip((y-(y0-soft))/soft,0,1)*np.clip(((y1+soft)-y)/soft,0,1)
    return np.repeat(m,w,1)
def process(i,fog_bands,reflect=None,rays=None,grade=(1.0,1.0,1.0)):
    img=cv2.imread(f"raw{i}.png").astype(np.float32)/255  # BGR
    h,w=img.shape[:2]
    if reflect:
        y=int(reflect*h/866)
        src=img[:y][::-1].copy()
        n=h-y; src=src[:n]
        if src.shape[0]<n: src=np.vstack([src,np.repeat(src[-1:],n-src.shape[0],0)])
        yy,xx=np.mgrid[0:n,0:w].astype(np.float32)
        ns=fbm(n,w,60,4,7)
        dx=(np.sin(yy*.9+ns*6)*(.8+yy*.006)).astype(np.float32)
        dy=(ns-.5)*2
        ref=cv2.remap(src,xx+dx,yy+dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
        ref=cv2.GaussianBlur(ref,(0,0),1.6)
        fade=np.linspace(.75,.35,n,dtype=np.float32)[:,None,None]
        water=np.array([.11,.07,.05],np.float32)  # BGR dark blue
        ref=ref*fade+water*(1-fade)*.8
        # ripple highlights
        st=(np.sin(yy*1.3+ns*20)>0.93).astype(np.float32)*(ns>.55)
        ref+=st[...,None]*np.array([.10,.08,.07],np.float32)
        img[y:]=ref
        img[y:y+3]*=.6
    lum=img.mean(2)
    # bloom
    br=np.clip(lum-.42,0,1)[...,None]*img*2
    bloom=cv2.GaussianBlur(br,(0,0),10)*.9+cv2.GaussianBlur(br,(0,0),36)*.9
    img=img+bloom*np.array([.85,.95,1.15],np.float32)
    if rays:
        cx,cy=rays[0]*w/400,rays[1]*h/866
        m=np.clip(lum-.5,0,1)[...,None]*img
        acc=np.zeros_like(img)
        for k in range(28):
            s=1+k*.035
            M=np.float32([[s,0,cx*(1-s)],[0,s,cy*(1-s)]])
            acc+=cv2.warpAffine(m,M,(w,h))*(1-k/28)
        img+=acc*.06*np.array([1.05,1,.9],np.float32)
    # fog
    for (y0,y1,soft,a,sc,seed) in fog_bands:
        n=fbm(h,w,sc*2.5,5,seed)
        n=np.clip((n-.35)*2.2,0,1)
        m=band(h,w,y0*h/866,y1*h/866,soft*h/866)*n*a
        col=np.array([.72,.62,.55],np.float32)  # BGR bluish grey
        img=img*(1-m[...,None])+col*m[...,None]
    # grade: cool shadows, keep warm highlights
    l=img.mean(2,keepdims=True)
    img=img*(1-0.25*(1-l))+np.array([.06,.03,0],np.float32)*(1-l)*.6
    img*=np.array(grade,np.float32)*1.12
    img=np.clip(img,0,None)**.9
    # soften vector edges
    img=cv2.GaussianBlur(img,(0,0),.7)
    # vignette
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
    v=1-.55*(((xx-w/2)/(w*.75))**2+((yy-h*.55)/(h*.7))**2)
    img*=np.clip(v,0,1)[...,None]
    # grain
    img+=rng.normal(0,.018,img.shape[:2]).astype(np.float32)[...,None]
    cv2.imwrite(f"p{i}.jpg",np.clip(img*255,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,92 if i!=7 else 80])
cfg={
 1:dict(fog_bands=[(560,640,40,.55,60,1),(700,866,80,.35,80,2),(380,470,60,.18,90,3)]),
 2:dict(fog_bands=[(470,560,50,.5,60,4),(600,700,60,.3,70,5)],grade=(1.0,.97,1.03)),
 3:dict(fog_bands=[(590,660,40,.5,60,6),(400,480,60,.15,90,7)]),
 4:dict(fog_bands=[(500,560,30,.45,60,8),(560,620,40,.25,70,9)],reflect=544),
 7:dict(fog_bands=[(580,650,30,.55,60,1),(700,866,80,.35,80,2),(380,470,60,.18,90,3)]),
 6:dict(fog_bands=[(580,650,30,.55,60,1),(700,866,80,.35,80,2),(380,470,60,.18,90,3)]),
 5:dict(fog_bands=[(500,580,40,.55,50,10),(620,760,60,.3,70,11)],rays=(250,220)),
}
for i in map(int,sys.argv[1:]): process(i,**cfg[i])
