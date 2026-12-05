import sys,json,re,base64,os,hashlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
def parse(s):
    m=re.search(r'const LOCK = (\{.*?\});',s,re.S); return json.loads(m.group(1)),m
def key(pw,L): return hashlib.pbkdf2_hmac('sha256',pw.encode(),base64.b64decode(L['salt']),L['iter'],32)
def decrypt(path,pw):
    s=open(path).read(); L,_=parse(s)
    return AESGCM(key(pw,L)).decrypt(base64.b64decode(L['iv']),base64.b64decode(L['ct']),None).decode()
def relock(path,plain,pw,out):
    s=open(path).read(); L,m=parse(s)
    iv=os.urandom(12)
    ct=AESGCM(key(pw,L)).encrypt(iv,plain.encode(),None)
    L2=dict(salt=L['salt'],iv=base64.b64encode(iv).decode(),iter=L['iter'],ct=base64.b64encode(ct).decode())
    open(out,'w').write(s[:m.start(1)]+json.dumps(L2)+s[m.end(1):])
if __name__=='__main__':
    pw=open(sys.argv[3]).read().strip()
    if sys.argv[1]=='dec': open(sys.argv[4],'w').write(decrypt(sys.argv[2],pw))
    else: relock(sys.argv[2],open(sys.argv[4]).read(),pw,sys.argv[5])
