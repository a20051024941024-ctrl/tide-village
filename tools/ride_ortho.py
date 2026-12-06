import math,glob,numpy as np,cv2,json
LAT0,LON0=24.912,120.975; KX=111320*math.cos(math.radians(LAT0)); KY=110570
d=json.load(open('out/data.json')); g=d['g']; X0,Y0=g['x0'],g['y0']; XW=(g['nx']-1)*g['s']; YW=(g['ny']-1)*g['s']
def mosaic(dirn,z,ext,flag):
  fs=glob.glob(f'{dirn}/{z}_*.{ext}'); xs=[int(f.split('_')[1]) for f in fs]; ys=[int(f.split('_')[2].split('.')[0]) for f in fs]
  mx,my=min(xs),min(ys); W=(max(xs)-mx+1)*256; H=(max(ys)-my+1)*256
  M=np.zeros((H,W,4 if flag else 3),np.uint8)
  for f,x,y in zip(fs,xs,ys):
    im=cv2.imread(f,cv2.IMREAD_UNCHANGED)
    if im is None: continue
    if flag and im.shape[2]==3: im=np.dstack([im,np.full(im.shape[:2],255,np.uint8)])
    M[(y-my)*256:(y-my+1)*256,(x-mx)*256:(x-mx+1)*256]=im[:,:,:M.shape[2]]
  return M,mx,my
def remap(M,mx,my,z,OW,OH,interp):
  u=np.arange(OW)+.5; v=np.arange(OH)+.5; U,V=np.meshgrid(u,v)
  x=X0+U/OW*XW; y=Y0+YW-V/OH*YW  # 上北
  lon=LON0+x/KX; lat=LAT0+y/KY; n=2**z
  px=((lon+180)/360*n-mx)*256-.5; py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-my)*256-.5
  return cv2.remap(M,px.astype(np.float32),py.astype(np.float32),interp)
if __name__=='__main__':
  M,mx,my=mosaic('ph',17,'jpg',False)
  # 浮水印：每張 256 圖塊同一個位置。用全部圖塊估計浮水印讓它變亮多少，再扣回去
  tiles=[]
  H,W=M.shape[:2]
  for ty in range(0,H,256):
    for tx in range(0,W,256): tiles.append(M[ty:ty+256,tx:tx+256].astype(np.float32))
  T=np.stack(tiles); hp=T-np.stack([cv2.GaussianBlur(t,(0,0),3) for t in T])
  wm=np.median(hp,axis=0).mean(axis=2)   # 浮水印的亮度（高通）
  wm=np.clip(wm,0,None); wm=cv2.GaussianBlur(wm,(0,0),.6)
  cv2.imwrite('wm.png',np.clip(wm*8,0,255).astype(np.uint8))
  a=np.clip(wm/60,0,.6)[...,None]  # 估計透明度
  for ty in range(0,H,256):
    for tx in range(0,W,256):
      t=M[ty:ty+256,tx:tx+256].astype(np.float32); M[ty:ty+256,tx:tx+256]=np.clip((t-a*255)/(1-a),0,255).astype(np.uint8)
  OW=4096; OH=round(4096*YW/XW)
  O=remap(M,mx,my,17,OW,OH,cv2.INTER_LINEAR)
  cv2.imwrite('ortho.jpg',O,[cv2.IMWRITE_JPEG_QUALITY,82]); print(O.shape)
  cv2.imwrite('ortho_small.jpg',cv2.resize(O[1700:2300,1300:2100],(800,600)))
