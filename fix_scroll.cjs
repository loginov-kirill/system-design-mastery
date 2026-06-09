const fs = require('fs');
const path = require('path');

const directoryPath = path.join(__dirname, 'src', 'labs');

function processDirectory(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let modified = false;

      // Fix the mistake: change `shrink-0 flex-1 min-h-0 md:flex-none` 
      // to `flex-1 min-h-0 md:flex-none md:shrink-0`
      const badString = 'shrink-0 flex-1 min-h-0 md:flex-none';
      const goodString = 'flex-1 min-h-0 md:flex-none md:shrink-0';
      if (content.includes(badString)) {
        content = content.replaceAll(badString, goodString);
        modified = true;
      }

      if (modified) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated ${file}`);
      }
    }
  }
}

processDirectory(directoryPath);
console.log('Done!');
