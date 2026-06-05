import fs from 'fs';

let content = fs.readFileSync('src/components/flow/SharedNodes.jsx', 'utf8');

content = content.replace(/style=\{\{\s*opacity:\s*0\s*\}\}/g, "style={{ opacity: data.isInteractive ? 1 : 0, width: 10, height: 10, background: '#1e293b', border: '2px solid #38bdf8', transition: 'opacity 0.2s', zIndex: 10 }}");

fs.writeFileSync('src/components/flow/SharedNodes.jsx', content);
