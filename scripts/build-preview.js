const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs');
fs.mkdirSync(output, { recursive: true });
for (const name of ['index.html', 'styles.css', 'app.js']) {
  let content = fs.readFileSync(path.join(root, 'public', name), 'utf8');
  if (name === 'index.html') {
    content = content.replace('<html lang="pt-BR">', '<html lang="pt-BR" data-demo="static">');
  }
  fs.writeFileSync(path.join(output, name), content);
}
console.log('Prévia estática gerada em docs/.');
