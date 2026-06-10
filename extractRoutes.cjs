const fs = require('fs');
const content = fs.readFileSync('src/App.jsx', 'utf8').split('\n');

const importsPart1 = content.slice(2, 5);
const lazyImports = content.slice(5, 142);
const routesContent = content.slice(147, 305);

const routesFileContent = 'import React, { lazy } from \'react\';\n' +
  'import { Routes, Route, Navigate } from \'react-router-dom\';\n' +
  importsPart1.join('\n') + '\n' +
  lazyImports.join('\n') + '\n\n' +
  'export default function AppRoutes() {\n' +
  '  return (\n' +
  routesContent.join('\n') + '\n' +
  '  );\n' +
  '}\n';

fs.writeFileSync('src/routes.jsx', routesFileContent);

const newAppFileContent = 'import React, { Suspense } from \'react\';\n' +
  'import { BrowserRouter } from \'react-router-dom\';\n' +
  'import AppRoutes from \'./routes\';\n\n' +
  'function App() {\n' +
  '  return (\n' +
  '    <BrowserRouter>\n' +
  '      <Suspense fallback={<div className=\"flex items-center justify-center w-full h-full min-h-[50vh] text-cyan-500 font-mono\">Loading lab...</div>}>\n' +
  '        <AppRoutes />\n' +
  '      </Suspense>\n' +
  '    </BrowserRouter>\n' +
  '  );\n' +
  '}\n\n' +
  'export default App;\n';

fs.writeFileSync('src/App.jsx', newAppFileContent);
