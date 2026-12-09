"""Build standings.csv and owha_games.csv from OWHA page extracts.
usage: python3 owha_build.py <in_dir> <out_dir>
in_dir/st.txt    : division name lines, then team rows 'Team #num<TAB>GP<TAB>W<TAB>L<TAB>T<TAB>OTL<TAB>SOL<TAB>PTS<TAB>GF<TAB>GA<TAB>DIFF<TAB>PIM<TAB>Win%'
in_dir/games.txt : 'YYYY-MM-DD|Home|hg|Away|ag|Venue' (blank goals for unplayed games), Southwest games only
"""
import csv,re,sys
inp,out=sys.argv[1:3]
rows=[];div=None;rank=0
for line in open(inp+'/st.txt'):
    line=line.rstrip('\n')
    if not line.strip() or line.startswith('Team\t'): continue
    if '\t' not in line: div=line.strip();rank=0;continue
    p=line.split('\t'); rank+=1
    rows.append(dict(division=div,rank=rank,team=re.sub(r' #\d+.*$','',p[0]),gp=p[1],w=p[2],l=p[3],t=p[4],otl=p[5],sol=p[6],pts=p[7],gf=p[8],ga=p[9],diff=p[10],pim=p[11],win_pct=p[12]))
assert len(rows)>=40,len(rows)
f=['division','rank','team','gp','w','l','t','otl','sol','pts','gf','ga','diff','pim','win_pct']
w=csv.DictWriter(open(out+'/standings.csv','w',newline=''),fieldnames=f,quoting=csv.QUOTE_ALL); w.writeheader(); w.writerows(rows)
g=[dict(zip(['date','home','hg','away','ag','venue'],l.rstrip('\n').split('|'))) for l in open(inp+'/games.txt') if l.strip()]
assert len(g)>=60,len(g)
w=csv.DictWriter(open(out+'/owha_games.csv','w',newline=''),fieldnames=['date','home','hg','away','ag','venue'],quoting=csv.QUOTE_ALL); w.writeheader(); w.writerows(g)
print(len(rows),'teams',len(g),'games')
