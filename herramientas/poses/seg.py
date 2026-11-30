import cv2,numpy as np
from scipy import ndimage as ndi
im=cv2.imread('/mnt/user-data/uploads/6650266f-image.png')
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
fg=(g<238).astype(np.uint8)
d=cv2.dilate(fg,np.ones((9,9),np.uint8))
lab,n=ndi.label(d)
out=[]
for i in range(1,n+1):
    ys,xs=np.where((lab==i)&(fg>0))
    if len(xs)<400: continue
    out.append((i,xs.min(),ys.min(),xs.max(),ys.max(),len(xs)))
for o in out:print(o)
vis=im.copy()
for i,x0,y0,x1,y1,a in out:
    cv2.rectangle(vis,(x0,y0),(x1,y1),(0,0,255),2);cv2.putText(vis,str(i),(x0,y0+14),0,.6,(255,0,0),2)
cv2.imwrite('seg.png',vis)
