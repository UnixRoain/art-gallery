import { cp, mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { resolve, relative, join, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const project = resolve(fileURLToPath(new URL('.', import.meta.url)));
const source = resolve(project, process.argv[2] ?? '.');
const output = resolve(project, process.argv[3] ?? '_site');
const imageTypes = new Set(['.avif', '.gif', '.jpeg', '.jpg', '.png', '.webp']);

if (output === source || output.startsWith(source + sep) && source !== project) {
  throw new Error('Output folder must be outside the source folder.');
}

async function listImages(folder) {
  const result = [];
  async function visit(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile() && imageTypes.has(extname(entry.name).toLowerCase())) {
        result.push(relative(source, path).split(sep).join('/'));
      }
    }
  }
  await visit(folder);
  return result.sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of ['index.html', 'style.css', 'main.js']) {
  await cp(join(source, file), join(output, file));
}
await cp(join(source, 'images'), join(output, 'images'), { recursive: true });
const paths = await listImages(join(source, 'images'));
const images = paths.map((path) => {
  let uploadedAt = '';
  try {
    uploadedAt = execFileSync('git', [
      'log', '--follow', '--diff-filter=A', '-1', '--format=%cI', '--', path,
    ], { cwd: source, encoding: 'utf8' }).trim();
  } catch {
    // A local copy without Git history can still produce a valid catalog.
  }
  return { path, uploadedAt };
});
await writeFile(join(output, 'photos.json'), JSON.stringify({ images }, null, 2) + '\n');
console.log(`Built gallery with ${images.length} image(s) at ${output}`);
