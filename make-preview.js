// Bundles the game into one HTML file for a claude.ai preview. Run: node make-preview.js <out.html>
const fs = require('fs');
const out = process.argv[2] || 'preview.html';
const html = fs.readFileSync('index.html', 'utf8');
const body = html.split('<body>')[1].split('</body>')[0]
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${fs.readFileSync(f, 'utf8')}\n</script>`)
  .replace(/<script>\s*if \('serviceWorker'[\s\S]*?<\/script>/, '');
const page = `<title>Sparkle Blocks</title>\n<style>\n${fs.readFileSync('style.css', 'utf8')}\n</style>\n${body}`;
fs.writeFileSync(out, page);
console.log('wrote', out, page.length, 'bytes');
