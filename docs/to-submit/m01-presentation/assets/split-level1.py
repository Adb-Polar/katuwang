"""Split dfd-level1.mmd into three readable views (dfd-level1a/b/c.mmd).
Usage: python3 split-level1.py dfd-level1.mmd   then render each with mmdc."""
import re,sys
src=open(sys.argv[1]).read().split('\n')
nodes={};edges=[];cls=[]
for l in src:
    m=re.match(r'\s+(\w+)(\[\"|\(\(\"|\[\(\")(.*)$',l)
    if m and '-->' not in l: nodes[m.group(1)]=l; continue
    m=re.match(r'\s+(\w+) -->\|.*\| (\w+)\s*$',l)
    if m: edges.append((m.group(1),m.group(2),l)); continue
    if l.strip().startswith('classDef'): cls.append(l)
groups={'a':(['P1','P2','P8'],'Accounts, administration &amp; notifications'),
        'b':(['P3','P4','P5','P6'],'Certification, classes, enrolment &amp; requests'),
        'c':(['P7','P9','P10'],'Session testing, abuse reporting &amp; chatbot')}
for k,(ps,title) in groups.items():
    es=[e for e in edges if e[0] in ps or e[1] in ps]
    used=[n for n in nodes if any(n in (a,b) for a,b,_ in es)]
    out=['---','title: Level 1 DFD, view '+k.upper()+' — '+title.replace('&amp;','&'),'---',
         '%%{init: {"layout": "elk", "flowchart": {"curve": "basis", "nodeSpacing": 40, "rankSpacing": 60}} }%%','flowchart LR',
         '    %% GENERATED from dfd-level1.mmd by split-level1.py — edit the master, not this file.']
    out+= [nodes[n] for n in used]+[e[2] for e in es]+cls
    ext=[n for n in used if n in ('L','T','A','MAIL')];pr=[n for n in used if n.startswith('P')];ds=[n for n in used if n.startswith('DS')]
    for c,lst in (('ext',ext),('proc',pr),('store',ds)):
        if lst: out.append('    class '+','.join(lst)+' '+c+';')
    open(f'dfd-level1{k}.mmd','w').write('\n'.join(out)+'\n')
    print(k,len(es),'flows',len(used),'nodes')
