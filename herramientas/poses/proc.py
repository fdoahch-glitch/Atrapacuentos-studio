import cv2,numpy as np,os,sys
from scipy import ndimage as ndi
SRC='/mnt/user-data/uploads/6650266f-image.png'
im=cv2.imread(SRC)
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
# 1 borrar números
fg=(g<238).astype(np.uint8)
lab,n=ndi.label(cv2.dilate(fg,np.ones((9,9),np.uint8)))
im2=im.copy()
for i in range(1,n+1):
    ys,xs=np.where(lab==i)
    if len(xs)<3000 and (xs.max()-xs.min())<60 and (ys.max()-ys.min())<45:
        im2[ys.min()-6:ys.max()+7,xs.min()-6:xs.max()+7]=255
im2[255:288,1355:1403]=255
g2=cv2.cvtColor(im2,cv2.COLOR_BGR2GRAY)
fg=(g2<238).astype(np.uint8)
lab,n=ndi.label(cv2.dilate(fg,np.ones((9,9),np.uint8)))
comps=[]
for i in range(1,n+1):
    ys,xs=np.where((lab==i)&(fg>0))
    if len(xs)>5000: comps.append((xs.min(),ys.min(),xs.max(),ys.max()))
assert len(comps)==20,len(comps)
# orden: 4 filas x 5 cols por centro
cy=sorted(comps,key=lambda c:(c[1]+c[3])/2)
orden=[]
for r in range(4):
    fila=sorted(cy[r*5:(r+1)*5],key=lambda c:(c[0]+c[2])/2);orden+=fila
print([ (o[0],o[1]) for o in orden][:6])
os.makedirs('crops',exist_ok=True)
for k,(x0,y0,x1,y1) in enumerate(orden,1):
    p=10
    c=im2[max(0,y0-p):y1+p,max(0,x0-p):x1+p]
    cv2.imwrite(f'crops/p{k:02d}.png',c)
