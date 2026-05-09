const puppeteer = require('puppeteer');

async function run() {
  console.log('\n=== ADVANCED RENDER SMOKE TEST ===\n');
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  const errors = [];
  page.on('pageerror', err => {
    console.log('  [ERROR] Page Error:', err.message);
    errors.push(err.message);
  });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('  [ERROR] Console Error:', msg.text());
      errors.push(msg.text());
    }
  });

  try {
    console.log('Navigating to http://localhost:3000...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Wait for a bit for animations/rendering
    await new Promise(r => setTimeout(r, 5000));

    const pageTitle = await page.title();
    console.log('Page Title:', pageTitle);

    const rootContent = await page.evaluate(() => {
      const root = document.getElementById('root');
      return {
        exists: !!root,
        childCount: root ? root.childElementCount : 0,
        textContentLength: root ? root.textContent.trim().length : 0,
        innerHTML: root ? root.innerHTML.substring(0, 200) : ''
      };
    });

    console.log('Root Check:', rootContent.exists ? 'EXISTS' : 'MISSING');
    console.log('Child Elements:', rootContent.childCount);
    console.log('Text Length:', rootContent.textContentLength);

    if (rootContent.textContentLength < 10 && rootContent.childCount === 0) {
      console.log('  [FAIL] Root element is EMPTY. The app likely crashed.');
    } else if (errors.some(e => e.includes('Render Error') || e.includes('Failed to execute'))) {
      console.log('  [FAIL] Render error detected in logs.');
    } else {
      console.log('  [PASS] Content detected in root. No major render crashes.');
    }

  } catch (e) {
    console.error('  [FAIL] Fatal test error:', e.message);
  } finally {
    await browser.close();
    console.log('\n=== TEST COMPLETE ===\n');
    process.exit(errors.length > 0 ? 1 : 0);
  }
}

run();
