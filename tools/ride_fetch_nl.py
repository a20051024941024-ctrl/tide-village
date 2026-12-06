import math,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor
def t(lat,lon,z):
  n=2**z; return (lon+180)/360*n, (1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
z=int(sys.argv[2]); L=sys.argv[1]; d=sys.argv[3]
x0,y0=t(24.928,120.955,z); x1,y1=t(24.896,120.995,z)
jobs=[(x,y) for x in range(int(x0),int(x1)+1) for y in range(int(y0),int(y1)+1)]
ext='jpg' if 'PHOTO' in L else 'png'
def get(j):
  x,y=j; f=f'{d}/{z}_{x}_{y}.{ext}'
  if os.path.exists(f) and os.path.getsize(f)>0: return 0
  for _ in range(3):
    r=subprocess.run(['curl','-s','-m','30','-o',f,'-w','%{http_code}',f'https://wmts.nlsc.gov.tw/wmts/{L}/default/GoogleMapsCompatible/{z}/{y}/{x}'],capture_output=True,text=True)
    if r.stdout=='200': return 0
  return 1
with ThreadPoolExecutor(6) as ex: bad=sum(ex.map(get,jobs))
print(L,z,len(jobs),'bad',bad, int(x0),int(y0),int(x1),int(y1))
