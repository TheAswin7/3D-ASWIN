const http = require('http');

const BASE = 'http://localhost:3000';

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', c => body += c);
      res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
    }).on('error', reject);
  });
}

async function run() {
  console.log('\n=== PORTFOLIO SMOKE TEST ===\n');
  let pass = 0, fail = 0;

  function check(name, value) {
    const ok = Boolean(value);
    console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}`);
    ok ? pass++ : fail++;
  }

  // 1. HTML shell
  try {
    const r = await get(BASE + '/');
    check('Server responds 200', r.status === 200);
    check('Has #root div', r.body.includes('id="root"'));
    check('Has main.tsx module', r.body.includes('main.tsx'));
    check('Has <title>', r.body.includes('<title>'));
    console.log(`       HTML size: ${r.body.length} bytes`);
  } catch(e) {
    check('Server reachable', false);
    console.log('  ERROR:', e.message);
  }

  // 2. Key public assets
  const assets = [
    '/frames/ezgif-frame-001.jpg',
    '/frames/ezgif-frame-072.jpg',
    '/frames/ezgif-frame-144.jpg',
    '/aswin_profile.jpg',
    '/planets/planet_2.png',
    '/planets/planet_45.png',
  ];

  console.log('\n--- Public Assets ---');
  for (const asset of assets) {
    try {
      const r = await get(BASE + asset);
      check(asset, r.status === 200);
    } catch(e) {
      check(asset, false);
    }
  }

  // 3. Vite JS bundle (main entry)
  console.log('\n--- JS Bundle ---');
  try {
    const r = await get(BASE + '/src/main.tsx');
    check('/src/main.tsx served', r.status === 200);
  } catch(e) {
    check('/src/main.tsx served', false);
  }

  // Summary
  console.log(`\n=== RESULT: ${fail === 0 ? 'ALL PASS' : fail + ' FAILED'} (${pass} passed, ${fail} failed) ===\n`);
}

run().catch(e => console.error('Fatal:', e));
