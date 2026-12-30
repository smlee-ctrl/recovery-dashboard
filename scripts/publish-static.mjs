// Vercel’s project output directory is still `public`. Copy the live static files there.
import { cpSync, mkdirSync, rmSync, existsSync } from 'node:fs';

const files = [
  'app.html', 'waitlist.html', 'invite.html', 'privacy.html', 'terms.html', 'accessibility.html', 'prd.html',
  'config.js', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml',
];
const dirs = ['assets', 'src', 'models', 'data'];

rmSync('public', { recursive: true, force: true });
mkdirSync('public', { recursive: true });
for (const file of files) {
  if (!existsSync(file)) throw new Error('Missing ' + file);
  cpSync(file, 'public/' + file);
}
for (const dir of dirs) {
  if (!existsSync(dir)) throw new Error('Missing ' + dir);
  cpSync(dir, 'public/' + dir, { recursive: true });
}
console.log('Published static Myo files to public/');
