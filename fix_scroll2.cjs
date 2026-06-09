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

      // Add flex-1 min-h-0 to the root div to prevent flexbox min-content blowout
      const badString = 'className="w-full h-full bg-[#050510]';
      const goodString = 'className="w-full h-full flex-1 min-h-0 bg-[#050510]';
      if (content.includes(badString)) {
        content = content.replaceAll(badString, goodString);
        modified = true;
      }
      
      const badString2 = 'className="w-full h-full flex-1 min-h-0 flex-1 min-h-0';
      if(content.includes(badString2)) {
         content = content.replaceAll(badString2, 'className="w-full h-full flex-1 min-h-0');
      }

      if (modified) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated root container in ${file}`);
      }
    }
  }
}

processDirectory(directoryPath);
console.log('Done root container fix!');
