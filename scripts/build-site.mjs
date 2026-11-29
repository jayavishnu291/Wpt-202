#!/usr/bin/env node
/**
 * Builds the website into site/public/ (FR-LP-03: the app name comes from ONE place).
 * Reads appName, supportEmail and website from config/app.ts, and replaces
 * {{APP_NAME}}, {{SUPPORT_EMAIL}} and {{WEBSITE}} in every file under site/src/.
 * Usage: npm run build:site   → then upload the CONTENTS of site/public/.
 */
import fs from 'node:fs';
import path from 'node:path';

const config = fs.readFileSync('config/app.ts', 'utf8');
const read = (key) => {
  const match = config.match(new RegExp(`${key}:\\s*"([^"]+)"`));
  if (!match) throw new Error(`config/app.ts has no ${key}`);
  return match[1];
};
const values = {
  '{{APP_NAME}}': read('appName'),
  '{{SUPPORT_EMAIL}}': read('supportEmail'),
  '{{WEBSITE}}': read('website'),
};

const from = 'site/src';
const to = 'site/public';
fs.rmSync(to, { recursive: true, force: true });

function copy(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const source = path.join(dir, entry.name);
    const target = path.join(to, path.relative(from, source));
    if (entry.isDirectory()) {
      fs.mkdirSync(target, { recursive: true });
      copy(source);
    } else if (/\.(html|css|txt)$/.test(entry.name)) {
      let text = fs.readFileSync(source, 'utf8');
      for (const [placeholder, value] of Object.entries(values)) text = text.split(placeholder).join(value);
      if (text.includes('{{')) throw new Error(`Unknown placeholder left in ${source}`);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text);
    } else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
  }
}
fs.mkdirSync(to, { recursive: true });
copy(from);
console.log(`Built site/public with app name "${values['{{APP_NAME}}']}".`);
