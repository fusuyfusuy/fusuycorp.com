import fs from 'fs';
import path from 'path';

const trDir = path.resolve('src/pages/sandboxes');
const enDir = path.resolve('src/pages/en/sandboxes');

if (!fs.existsSync(enDir)) {
  fs.mkdirSync(enDir, { recursive: true });
}

const files = fs.readdirSync(trDir).filter(f => f.endsWith('.astro') && f !== 'index.astro');

for (const file of files) {
  const trFilePath = path.join(trDir, file);
  const enFilePath = path.join(enDir, file);
  let content = fs.readFileSync(trFilePath, 'utf8');

  // Ensure TR version has lang="tr"
  if (!content.includes('lang="tr"')) {
    content = content.replace('<BaseLayout', '<BaseLayout \n  lang="tr"');
    fs.writeFileSync(trFilePath, content, 'utf8');
  }

  // Create EN version
  let enContent = content
    // Replace relative paths
    .replace(/\.\.\/\.\.\/layouts\/BaseLayout\.astro/g, '../../../layouts/BaseLayout.astro')
    .replace(/\.\.\/\.\.\/components\/sandboxes\//g, '../../../components/sandboxes/')
    // Replace lang
    .replace(/lang="tr"/g, 'lang="en"')
    // Replace currentPath
    .replace(/currentPath="\/sandboxes\/([^"]+)"/g, 'currentPath="/en/sandboxes/$1"')
    // Breadcrumbs link replacement
    .replace(/href="\/"/g, 'href="/en"')
    .replace(/href="\/sandboxes"/g, 'href="/en/sandboxes"')
    .replace(/href="\/sandboxes\/([^"]+)"/g, 'href="/en/sandboxes/$1"')
    .replace(/>ROOT</g, '>DIRECTORY<')
    .replace(/>DİZİN</g, '>DIRECTORY<')
    .replace(/>KUM HAVUZU</g, '>SANDBOXES<')
    .replace(/>← ALL SANDBOXES</g, '>← ALL SANDBOXES<');

  fs.writeFileSync(enFilePath, enContent, 'utf8');
  console.log(`✓ Synced EN Sandbox: ${file}`);
}

console.log('✅ ALL EN SANDBOXES GENERATED SUCCESSFULLY');
