import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

async function exploreArtwork(entry, pages) {
  const [page, anchor] = entry.split('#');
  if (!pages.has(page)) pages.set(page, readFile(resolve('dist', page), 'utf8'));
  const html = await pages.get(page);
  const article = [...html.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/gi)]
    .find(([, attributes]) => attributes.includes(`id="${anchor}"`))?.[2] || '';
  const collection = article.split(`id="${anchor}--collection"`)[1] || article;
  const artwork = new Map();
  for (const [tag] of collection.matchAll(/<img\b[^>]*>/gi)) {
    const attributes = Object.fromEntries([...tag.matchAll(/\b(src|alt|width|height)="([^"]*)"/g)]
      .map(([, key, value]) => [key, value]));
    if (!attributes.src) continue;
    const src = posix.join(posix.dirname(page), attributes.src);
    if (!artwork.has(src)) artwork.set(src, {...attributes, src});
  }
  if (!artwork.size) throw Error(`个人设计探索缺少作品图片: ${entry}`);
  const credit = article.match(/<span class="credit-copy">([^<]+)<\/span>/)?.[1];
  return {artwork: [...artwork.values()], credit};
}

export async function compileContent(target='dist') {
  const projects=JSON.parse(await readFile('content/projects.json','utf8'));
  const explorePages = new Map();
  const {aliases, catalogVersions=[]}=JSON.parse(await readFile('content/video-sources.json','utf8'));
  const result=await Promise.all(projects.map(async project=>{
    const p={...project};
    for(const field of ['cover','card','tab']) if(p[field]) {
      const digest=createHash('sha256').update(await readFile(resolve('dist',p[field]))).digest('hex').slice(0,12);
      p[field]+=`?v=${digest}`;
    }
    if(p.films)p.films=await Promise.all(p.films.map(async film=>{
      const item={...film};
      for(const field of ['src','poster'])if(item[field]) {
        const digest=createHash('sha256').update(await readFile(resolve('dist',item[field]))).digest('hex').slice(0,12);
        item[field]+=`?v=${digest}`;
      }
      return item;
    }));
    if(p.catalogItems)p.catalogItems=await Promise.all(p.catalogItems.map(async item=>{
      const result={...item};
      for(const field of ['image','coverVideo']) if(item[field]) {
        const digest=createHash('sha256').update(await readFile(resolve('dist',item[field]))).digest('hex').slice(0,12);
        result[field]+=`?v=${digest}`;
      }
      if(item.group==='explore') Object.assign(result, await exploreArtwork(item.entry, explorePages));
      return result;
    }));
    return p;
  }));
  // Share the catalog's cache key so the same film is reused across players.
  const films=new Map(result.flatMap(p=>p.films||[]).map(f=>[f.src.split('?')[0],f.src]));
  const sources=Object.fromEntries(Object.entries(aliases).map(([alias,source])=>{
    const id=posix.basename(alias,'.mp4');
    const versioned=catalogVersions.includes(id) ? films.get(source) : source;
    if(!versioned)throw Error('共享影片未在目录中找到 '+source);
    return [id,'/'+versioned];
  }));
  await writeFile(resolve(target,'shared-video-sources.js'), '/* Generated from content/video-sources.json. */\nwindow.PORTFOLIO_VIDEO_SOURCES='+JSON.stringify(sources)+';\n');
  await writeFile(resolve(target,'project-data.js'),`/* Generated from content/projects.json. Run npm run content after editing. */\nwindow.PORTFOLIO_PROJECTS=${JSON.stringify(result).replaceAll('<','\\u003c')};\n`);
  if(target!=='dist')for(const p of projects)if(p.description) {
    const page=resolve(target,p.entry),html=await readFile(page,'utf8');
    const escape=text=>text.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    const meta=`<meta name="description" content="${escape(p.description)}">`;
    const existing=/<meta\b[^>]*\bname=["']description["'][^>]*>/i;
    await writeFile(page,existing.test(html)?html.replace(existing,meta):html.replace(/<\/head>/i,meta+'\n</head>'));
  }
  return projects;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await compileContent();
