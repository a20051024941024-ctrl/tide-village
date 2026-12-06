# 空拍照去霧、加飽和（ground.jpg 用）
import cv2,numpy as np,sys
O=cv2.imread(sys.argv[1]).astype(np.float32)/255
lo=np.percentile(O.reshape(-1,3),1.5,axis=0); hi=np.percentile(O.reshape(-1,3),99.5,axis=0)
A=np.clip((O-lo*0.55)/(hi-lo*0.55),0,1)**0.82
hsv=cv2.cvtColor(A.astype(np.float32),cv2.COLOR_BGR2HSV); hsv[...,1]=np.clip(hsv[...,1]*1.2,0,1); A=cv2.cvtColor(hsv,cv2.COLOR_HSV2BGR)
cv2.imwrite(sys.argv[2],(np.clip(A,0,1)*255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,82])
