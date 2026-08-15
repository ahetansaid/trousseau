require('dotenv').config({ path: '.env.local', quiet: true });
const { createHash, randomBytes } = require('node:crypto');
const { neon } = require('@neondatabase/serverless');
const sql = neon(process.env.DATABASE_URL);
const BASE = 'https://trousseau-seven.vercel.app';
const MDP = 'Bj!2026#Sog4bat-TEST';

(async () => {
  const [u] = await sql`select id from utilisateur where role = 'admin' limit 1`;
  const jeton = randomBytes(32).toString('base64url');
  const emp = createHash('sha256').update(jeton).digest('hex');
  await sql`insert into session (empreinte, utilisateur_id, expire_le)
            values (${emp}, ${u.id}, ${new Date(Date.now() + 900000)})`;
  const coo = { cookie: `trousseau_session=${jeton}` };

  let code = 0, texte = '';
  for (let i = 0; i < 40; i++) {
    const r = await fetch(BASE + '/clients/export', { headers: coo });
    code = r.status;
    if (code === 200) { texte = await r.text(); break; }
    await new Promise((s) => setTimeout(s, 15000));
  }

  const lignes = texte.replace('\ufeff', '').split('\r\n').filter(Boolean);
  const ok = [
    ['/clients/export répond 200', code === 200],
    ['en-tête de colonnes présent', lignes[0]?.startsWith('Client;Type;Ville')],
    ['au moins une ligne de données', lignes.length > 1],
    ['aucun mot de passe dans le fichier', !texte.includes(MDP)],
  ];
  for (const [t, v] of ok) console.log(`  ${v ? '✓' : '✗'} ${t}`);
  console.log('\n  ' + (lignes[0] || ''));
  console.log('  ' + (lignes[1] || ''));
  await sql`delete from session where empreinte = ${emp}`;
})();
