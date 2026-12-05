"""Replace raw.mhr / raw.mhr_games in an HTML page's embedded `var raw = {...}` and the update label.
usage: python3 patch_raw.py page.html mhr.csv mhr_games.csv "2 Dec"
"""
import json,re,sys
p,m,g,lab=sys.argv[1:5]
s=open(p).read()
i=s.index('var raw = ')+len('var raw = ')
obj,end=json.JSONDecoder().raw_decode(s,i)
assert 'mhr' in obj and 'mhr_games' in obj, list(obj)
obj['mhr']=open(m).read(); obj['mhr_games']=open(g).read()
s=s[:i]+json.dumps(obj,ensure_ascii=False)+s[end:]
s=re.sub(r"MHR's \d{1,2} [A-Z][a-z]{2} update",f"MHR's {lab} update",s)
open(p,'w').write(s); print('ok',p)
