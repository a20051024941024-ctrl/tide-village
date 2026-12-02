# 用法：python3 vclust.py in.glb out.glb 格子大小 貼圖邊長
# 頂點分格簡化（每格用面的二次誤差找最好的點）：先把同位置的點焊在一起再分格，所以不會裂開；貼圖座標照原本的貼圖區塊各自平均
import json,struct,sys,io,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from PIL import Image
inp,out,cell,tex=sys.argv[1],sys.argv[2],float(sys.argv[3]),int(sys.argv[4])
b=open(inp,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+l]); BIN=b[20+l+8:]; bv=J['bufferViews']
def acc(i,dt,n):
    a=J['accessors'][i]; v=bv[a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(BIN,dtype=dt,count=a['count']*n,offset=o).reshape(-1,n)
pr=J['meshes'][0]['primitives'][0]
P=acc(pr['attributes']['POSITION'],np.float32,3).astype(np.float64); UV=acc(pr['attributes']['TEXCOORD_0'],np.float32,2).astype(np.float64)
ct=J['accessors'][pr['indices']]['componentType']; I=acc(pr['indices'],{5125:np.uint32,5123:np.uint16}[ct],1).reshape(-1,3).astype(np.int64)
mn=P.min(0); G=np.floor((P-mn)/cell).astype(np.int64); dims=G.max(0)+1
cid_raw=(G[:,0]*dims[1]+G[:,1])*dims[2]+G[:,2]; ucid,cid=np.unique(cid_raw,return_inverse=True); NC=len(ucid)
# 每格的二次誤差
p0,p1,p2=P[I[:,0]],P[I[:,1]],P[I[:,2]]; n=np.cross(p1-p0,p2-p0); ar=np.linalg.norm(n,axis=1); ok=ar>1e-14; nn=np.zeros_like(n); nn[ok]=n[ok]/ar[ok,None]; d=-(nn*p0).sum(1)
A=np.zeros((NC,3,3)); Bv=np.zeros((NC,3)); 
outer=nn[:,:,None]*nn[:,None,:]*ar[:,None,None]; bd=nn*(d*ar)[:,None]
for k in range(3):
    c=cid[I[:,k]]; np.add.at(A,c,outer); np.add.at(Bv,c,bd)
cnt=np.bincount(cid,minlength=NC); mean=np.stack([np.bincount(cid,weights=P[:,k],minlength=NC) for k in range(3)],1)/cnt[:,None]
# 解 A x = -b，用 SVD 把很小的方向丟掉，從平均點出發
U,S,Vt=np.linalg.svd(A); rhs=-(Bv+np.einsum('nij,nj->ni',A,mean)); Sinv=np.where(S>1e-3*S[:,:1]+1e-18,1/np.maximum(S,1e-30),0)
dx=np.einsum('nji,nj->ni',Vt,Sinv*np.einsum('nji,nj->ni',U,rhs)); X=mean+dx
lo=mn+np.stack([ucid//(dims[1]*dims[2]),(ucid//dims[2])%dims[1],ucid%dims[2]],1)*cell; X=np.clip(X,lo-0.25*cell,lo+1.25*cell)
# 新的三角形：三個角在不同格才留
T=cid[I]; keep=(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2]); Ik=I[keep]; Tk=T[keep]
# 去掉重複的面（同三格）
key=np.sort(Tk,axis=1); _,ui=np.unique(key,axis=0,return_index=True); Ik=Ik[ui]; Tk=Tk[ui]
# 貼圖區塊：同一格裡用原本的邊連在一起的點算同一個新頂點
e=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); e=e[cid[e[:,0]]==cid[e[:,1]]]
nc,lab=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(P),len(P))),directed=False)
used,vi=np.unique(lab[Ik],return_inverse=True); vi=vi.reshape(-1,3); NV=len(used)
remap=np.full(nc,-1,dtype=np.int64); remap[used]=np.arange(NV); lv=remap[lab]; m=lv>=0
c2=np.bincount(lv[m],minlength=NV); uv=np.stack([np.bincount(lv[m],weights=UV[m,k],minlength=NV) for k in range(2)],1)/c2[:,None]
vc=np.zeros(NV,dtype=np.int64); vc[lv[m]]=cid[m]; pos=X[vc]
# 面的方向如果被翻過來就丟掉太薄的；法線：同位置、角度差 60 度內的一起平均
q0,q1,q2=pos[vi[:,0]],pos[vi[:,1]],pos[vi[:,2]]; fn=np.cross(q1-q0,q2-q0); fa=np.linalg.norm(fn,axis=1); g=fa>1e-12; vi=vi[g]; fn=fn[g]
own=np.zeros((NV,3)); 
for k in range(3): np.add.at(own,vi[:,k],fn)
ownn=own/np.maximum(np.linalg.norm(own,axis=1,keepdims=True),1e-20)
order=np.argsort(vc,kind='stable'); st=np.r_[0,np.flatnonzero(np.diff(vc[order]))+1,NV]; N=ownn.copy()
for a,z in zip(st[:-1],st[1:]):
    if z-a<2: continue
    ids=order[a:z]; D=ownn[ids]@ownn[ids].T; N[ids]=(D>0.5).astype(float)@own[ids]
N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-20)
print('tris',len(I),'->',len(vi),'verts',NV)
# 貼圖
im=J['images'][J['textures'][J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; v=bv[im['bufferView']]; o=v.get('byteOffset',0)
t=Image.open(io.BytesIO(BIN[o:o+v['byteLength']])).convert('RGB'); print('tex',t.size); t=t.resize((tex,tex),Image.LANCZOS); bio=io.BytesIO(); t.save(bio,'JPEG',quality=88,optimize=True); jb=bio.getvalue()
chunks=[];off=0;BV=[]
def push(buf,target=None):
    global off
    pad=(4-len(buf)%4)%4; d={'buffer':0,'byteOffset':off,'byteLength':len(buf)}
    if target: d['target']=target
    BV.append(d); chunks.append(buf+b'\0'*pad); off+=len(buf)+pad; return len(BV)-1
pf=pos.astype(np.float32); nf=N.astype(np.float32); uf=uv.astype(np.float32); idx=vi.astype(np.uint32).reshape(-1)
AC=[{'bufferView':push(pf.tobytes(),34962),'componentType':5126,'count':NV,'type':'VEC3','min':pf.min(0).tolist(),'max':pf.max(0).tolist()},
    {'bufferView':push(nf.tobytes(),34962),'componentType':5126,'count':NV,'type':'VEC3'},
    {'bufferView':push(uf.tobytes(),34962),'componentType':5126,'count':NV,'type':'VEC2'},
    {'bufferView':push(idx.tobytes(),34963),'componentType':5125,'count':len(idx),'type':'SCALAR'}]
ib=push(jb)
O={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'TEXCOORD_0':2},'indices':3,'material':0}]}],
 'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':0.6},'doubleSided':True}],'textures':[{'source':0,'sampler':0}],'samplers':[{'magFilter':9729,'minFilter':9987}],'images':[{'bufferView':ib,'mimeType':'image/jpeg'}],
 'accessors':AC,'bufferViews':BV,'buffers':[{'byteLength':off}]}
js=json.dumps(O).encode(); js+=b' '*((4-len(js)%4)%4); bn=b''.join(chunks)
open(out,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bn))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bn),0x004E4942)+bn); print('bytes',12+16+len(js)+len(bn))
