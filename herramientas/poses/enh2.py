import cv2,numpy as np
from scipy import ndimage as ndi
def recorte(path):
    c=cv2.imread(path)
    gg=cv2.cvtColor(c,cv2.COLOR_BGR2GRAY);sat=cv2.cvtColor(c,cv2.COLOR_BGR2HSV)[...,1]
    bg=((gg>226)&(sat<42)).astype(np.uint8)
    lb,n=ndi.label(bg)
    border=set(np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]))-{0}
    fondo=np.isin(lb,list(border))
    solid=(~fondo).astype(np.uint8)
    solid=cv2.morphologyEx(solid,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    lb2,n2=ndi.label(solid)
    if n2>1:
        sz=ndi.sum(solid,lb2,range(1,n2+1));solid=(lb2==(1+int(np.argmax(sz)))).astype(np.uint8)
    solid=ndi.binary_fill_holes(solid).astype(np.uint8)
    solid=cv2.erode(solid,np.ones((3,3),np.uint8))
    a=cv2.GaussianBlur(solid.astype(np.float32),(0,0),1.6)
    a=np.clip((a-.3)/.4,0,1)
    a[a<.04]=0
    rgba=np.dstack([c,(a*255).astype(np.uint8)])
    ys,xs=np.where(rgba[...,3]>8)
    return rgba[max(0,ys.min()-4):ys.max()+5,max(0,xs.min()-4):xs.max()+5]
