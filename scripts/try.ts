// Dev helper: build sample sites into ./out to look at them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { compose } from '../src/core/brain';
import { renderSite } from '../src/core/render';
import { auditSite } from '../src/core/audit';

const samples = [
  { name: 'Trattoria Bella', description: 'elegant italian restaurant in Rome with a gallery', city: 'Rome', email: 'ciao@bella.example', phone: '+39 06 1234567', address: 'Via Roma 12', seed: 11, hours: [{ days: 'Mon to Fri', time: '12:00 to 23:00' }, { days: 'Sat, Sun', time: '10:00 to 24:00' }] },
  { name: 'Flowdesk', description: 'saas tool for teams, dark futuristic', seed: 22 },
  { name: 'Iron Temple', description: 'bold gym with personal training, multi page', city: 'Austin', email: 'hi@iron.example', seed: 33 },
  { name: 'Fade Factory', description: 'barbershop, raw street style, no gallery', city: 'Berlin', phone: '+49 30 123456', email: 'cut@fade.example', seed: 44 },
];
for (const a of samples) {
  const { spec, understanding } = compose(a);
  const { files } = renderSite(spec);
  const dir = join('out', spec.id.replace(/-[a-z0-9]+$/, ''));
  for (const f of files) {
    const p = join(dir, f.path);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, f.data);
  }
  const issues = auditSite(spec, files);
  console.log(a.name, '->', understanding.industry, spec.theme.style, spec.theme.mode, spec.theme.fontPair, '| pages', spec.pages.length, '| files', files.length, '| audit', issues.length ? issues : 'clean');
}
