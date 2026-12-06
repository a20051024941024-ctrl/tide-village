# 玩家附近用的高解析空拍照：0.5 公尺一格，切成 256 公尺一塊（512x512）
import numpy as np,cv2,math,os
from ortho import X0,Y0,XW,YW,LAT0,LON0,KX,KY
M=cv2.imread('m18_clean.png'); mx,my=np.load('m18_origin.npy')
TS=256; PX=512; NI=math.ceil(XW/TS); NJ=math.ceil(YW/TS)
OUT='/home/claude/tide-village/ride/hi'; os.makedirs(OUT,exist_ok=True)
# 調色參數用整張圖算
O=M.astype(np.float32)/255
lo=np.percentile(O[::4,::4].reshape(-1,3),1.5,axis=0); hi=np.percentile(O[::4,::4].reshape(-1,3),99.5,axis=0)
tmF=cv2.imread('treemask.png',0)  # 跟 ortho.jpg 一樣的範圍（4096 寬）
z=18; n=2**z
for j in range(NJ):
  for i in range(NI):
    # 這塊的本地座標：x 從 X0+i*TS，y 從 Y0+j*TS（j=0 在最南邊）
    u=np.arange(PX)+.5; v=np.arange(PX)+.5; U,V=np.meshgrid(u,v)
    x=X0+i*TS+U/PX*TS; y=Y0+(j+1)*TS-V/PX*TS
    lon=LON0+x/KX; lat=LAT0+y/KY
    px=((lon+180)/360*n-mx)*256-.5; py=((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n-my)*256-.5
    t=cv2.remap(M,px.astype(np.float32),py.astype(np.float32),cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255
    A=np.clip((t-lo*0.55)/(hi-lo*0.55),0,1)**0.82
    hsv=cv2.cvtColor(A.astype(np.float32),cv2.COLOR_BGR2HSV); hsv[...,1]=np.clip(hsv[...,1]*1.2,0,1); A=cv2.cvtColor(hsv,cv2.COLOR_HSV2BGR)*255
    # 樹下改成落葉泥土色
    gu=((x-X0)/XW*tmF.shape[1]).astype(np.float32); gv=((1-(y-Y0)/YW)*tmF.shape[0]).astype(np.float32)
    tm=cv2.remap(tmF,gu,gv,cv2.INTER_LINEAR).astype(np.float32)/255; tm=cv2.GaussianBlur(tm,(0,0),6)[...,None]
    lum=A.mean(2,keepdims=True)/255; floor=np.array([48,74,92],np.float32)*(0.75+lum*0.8)
    A=A*(1-tm*.7)+floor*(tm*.7)
    lum=A.mean(2,keepdims=True)/255; k=np.clip(1-lum*1.3,0,1)
    A[...,0]*=1-0.16*k[...,0]; A[...,1]*=1+0.05*k[...,0]; A[...,2]*=1+0.03*k[...,0]
    cv2.imwrite(f'{OUT}/{i}_{j}.jpg',np.clip(A,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,72])
print(NI,NJ)
