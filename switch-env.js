import fs from 'fs';
const replaceInFile = (filePath, searchValue, replaceValue) => {
  fs.readFile(filePath, 'utf8', (err, data) => {
    if (err) throw err;
    const result = data.replace(new RegExp(searchValue, 'g'), replaceValue);
    fs.writeFile(filePath, result, 'utf8', (err) => {
      if (err) throw err;
      console.log(`Switch environment in ${filePath}`);
    });
  });
};
if (process.env.NODE_ENV === 'production') {
  replaceInFile(
    'src/client/config.ts',
    'http://localhost:4444',
    'https://stephenbelovarich.com',
  );
  replaceInFile(
    'src/server/config.ts',
    'http://localhost:4444',
    'https://stephenbelovarich.com',
  );
} else if (process.env.NODE_ENV === 'development') {
  replaceInFile(
    'src/client/config.ts',
    'https://stephenbelovarich.com',
    'http://localhost:4444',
  );
  replaceInFile(
    'src/server/config.ts',
    'https://stephenbelovarich.com',
    'http://localhost:4444',
  );
}
