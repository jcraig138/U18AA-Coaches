"""Replace embedded datasets in a page's `var raw = {...}`.
usage: python3 patch_csvs.py page.html key=file.csv [key=file.csv ...]
"""
import json,sys
p=sys.argv[1]; s=open(p).read(); i=s.index('var raw = ')+10; o,end=json.JSONDecoder().raw_decode(s,i)
for kv in sys.argv[2:]:
    k,f=kv.split('=',1); assert k in o,k; o[k]=open(f).read(); print('replaced',k)
open(p,'w').write(s[:i]+json.dumps(o,ensure_ascii=False)+s[end:])
