import os, json
ids = sorted(f[:-5] for f in os.listdir('/home/user/ads/src/specs') if f.endswith('.json') and (f.startswith('DSQ-') or f == 'ad01.json'))
lines = []
for i, f in enumerate(ids):
    lines.append(f'import s{i} from "./{f}.json";')
lines.append('export const SPECS: { id: string; spec: any }[] = [')
for i, f in enumerate(ids):
    lines.append(f'  {{ id: "{ "DSQ-AD01" if f == "ad01" else f}", spec: s{i} }},')
lines.append('];')
open('/home/user/ads/src/specs/all.ts', 'w').write('\n'.join(lines) + '\n')
print(ids)
