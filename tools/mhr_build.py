"""Build mhr.csv and mhr_games.csv from MyHockeyRankings page extracts.
usage: python3 mhr_build.py <in_dir> <out_dir> <season_start_year>
in_dir/ranks.txt : one line per team, 'rank|Team Name U18 AA (ON)|record|rating|agd|sched' (rank may carry an arrow)
in_dir/ids.txt   : 'Team Name U18 AA (ON)=mhr_id;...'
in_dir/games.txt : one line per tracked team, 'Team Name<TAB>Mon D|Opponent**|W|3-1;...'
"""
import csv,re,sys,datetime
inp,out,y0=sys.argv[1],sys.argv[2],int(sys.argv[3])
clean=lambda n:re.sub(r'\s+U18 AAA?$','',re.sub(r'\s*\(ON\)$','',n.strip().rstrip('*').strip())).replace(' U18 AA','') if n else n
def nm(n):
    n=n.strip().rstrip('*').strip()
    n=re.sub(r'\s*\(ON\)$','',n)
    n=re.sub(r'\s+(\(#\d+\)\s+)?U18 AAA?$',lambda m:(' '+m.group(1).strip()) if m.group(1) else '',n)
    return n.strip()
ids={}
for part in open(f'{inp}/ids.txt').read().strip().split(';'):
    k,v=part.rsplit('=',1); ids[re.sub(r'\s*\(#\d+\)$','',nm(k))]=v
M=[]
for l in open(f'{inp}/ranks.txt'):
    if not l.strip(): continue
    r,t,rec,ra,agd,sc=[x.strip() for x in l.rstrip('\n').split('|')]
    t=re.sub(r'\s*\(#\d+\)$','',nm(t)); M.append(dict(rank=int(re.match(r'\d+',r).group()),team=t,mhr_id=ids.get(t,''),record=rec,rating=ra,agd=agd,sched=sc))
assert len(M)>=40, len(M)
mon={m:i for i,m in enumerate(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],1)}
G=[]
for l in open(f'{inp}/games.txt'):
    if not l.strip(): continue
    team,payload=l.rstrip('\n').split('\t')
    for g in payload.split(';'):
        if not g: continue
        d,opp,res,sc=g.split('|'); mo,dd=d.split(); mo=mon[mo]
        yr=y0 if mo>=7 else y0+1
        typ='tournament' if opp.rstrip().endswith('**') else ('league' if opp.rstrip().endswith('*') else 'exhibition')
        gf,ga=sc.split('-')
        G.append(dict(team=team,date=f'{yr}-{mo:02d}-{int(dd):02d}',opponent=nm(opp),type=typ,result=res,gf=int(gf),ga=int(ga)))
for name,rows,f in (('mhr',M,['rank','team','mhr_id','record','rating','agd','sched']),('mhr_games',G,['team','date','opponent','type','result','gf','ga'])):
    with open(f'{out}/{name}.csv','w',newline='') as o:
        w=csv.DictWriter(o,fieldnames=f,quoting=csv.QUOTE_ALL); w.writeheader(); [w.writerow(r) for r in rows]
print(len(M),'teams',len(G),'games')
