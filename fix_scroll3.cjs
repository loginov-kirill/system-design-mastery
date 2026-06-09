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

      // Fix flex children squishing instead of scrolling in inline panels
      const badString = 'overflow-y-auto custom-scrollbar"';
      const goodString = 'overflow-y-auto custom-scrollbar [&>*]:shrink-0"';
      
      // Ensure we don't duplicate
      if (content.includes(badString) && !content.includes(goodString)) {
        content = content.replaceAll(badString, goodString);
        modified = true;
      }
      
      const badString2 = 'custom-scrollbar"';
      const goodString2 = 'custom-scrollbar [&>*]:shrink-0"';
      if (content.includes(badString2) && !content.includes(goodString2) && content.includes('md:w-[450px]') && content.includes('flex flex-col order-1')) {
         content = content.replaceAll(badString2, goodString2);
         modified = true;
      }

      if (modified) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated inline panel in ${file}`);
      }
    }
  }
}

processDirectory(directoryPath);
console.log('Done inline panel fix!');
