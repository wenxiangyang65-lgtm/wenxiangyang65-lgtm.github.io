import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, relative, extname } from 'node:path';
import { execFileSync } from 'node:child_process';

export async function filesIn(dir) {
  const result=[];
  for(const entry of await readdir(dir,{withFileTypes:true})) {
    const path=resolve(dir,entry.name);
    if(entry.isSymbolicLink())throw Error(`部署文件不能包含软链接: ${path}`);
    if(entry.isDirectory())result.push(...await filesIn(path));else result.push(path);
  }
  return result;
}
export async function check() {
  const root=resolve('dist'),files=await filesIn(root),errors=[],projects=JSON.parse(await readFile('content/projects.json','utf8'));
  if(projects.length<1)throw Error('作品目录为空');
  const catalogGroupIds=new Set(['integrated','film','operations','explore']);
  const slugs=new Set(),numbers=new Set(),catalogIds=new Set(),catalogGroups=new Set();
  async function localReference(raw,source) {
    raw=raw.replaceAll('&amp;','&');
    if(!raw||raw.startsWith('#')||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw))return;
    let path;
    try {path=decodeURIComponent(raw.split(/[?#]/)[0]);}catch {errors.push(`错误的资源地址: ${raw}`);return;}
    if(!path)return;
    const target=path.startsWith('/')?resolve(root,'.'+path):resolve(source,'..',path);
    if(!target.startsWith(root+'/')&&target!==root){errors.push(`资源越出站点目录: ${raw}`);return;}
    try {const info=await stat(target);if(info.isDirectory())await stat(resolve(target,'index.html'));}catch{errors.push(`${relative(root,source)} → ${raw}`);}
  }
  const videoSources=JSON.parse(await readFile('content/video-sources.json','utf8')).aliases;
  const excluded=new Set(JSON.parse(await readFile('content/publish-exclusions.json','utf8')).paths);
  for(const [alias,target] of Object.entries(videoSources)) {
    if(!alias.endsWith('.mp4')||!target.endsWith('.mp4')||alias===target||videoSources[target]||excluded.has(target))errors.push(`共享视频映射无效: ${alias}`);
    await localReference(alias,resolve(root,'index.html'));
    await localReference(target,resolve(root,'index.html'));
    if(!excluded.has(alias))errors.push(`共享视频副本仍被打包: ${alias}`);
  }
  for(const p of projects) {
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||slugs.has(p.slug)||numbers.has(p.n))errors.push(`重复或无效项目: ${p.slug}`);
    slugs.add(p.slug);numbers.add(p.n);
    if(!Number.isInteger(p.n)||p.n<1||!p.title||!['original','sleeve'].includes(p.template))errors.push(`项目字段不完整: ${p.slug}`);
    for(const value of [p.title,p.label,p.category])if(value&&/[<>]/.test(value))errors.push(`项目文字不能包含 HTML: ${p.slug}`);
    if(p.entry!==`projects/${p.slug}/index.html`)errors.push(`项目入口不在自身目录: ${p.slug}`);
    for(const key of ['entry','cover',...(p.template==='original'?['card',...(p.spin?['tab']:[])]:[])]) {
      if(!p[key]||p[key].startsWith('/')||p[key].includes('..')||!/^[-a-zA-Z0-9_./]+$/.test(p[key]||''))errors.push(`项目资源路径无效: ${p.slug}/${key}`);
      else await localReference(p[key],resolve(root,'index.html'));
    }
    if(p.films) {
      if(!Array.isArray(p.films)||!p.films.length)errors.push(`影片配置为空: ${p.slug}`);
      else for(const film of p.films) {
        if(!film.label||!film.src||!film.src.endsWith('.mp4'))errors.push(`影片字段不完整: ${p.slug}`);
        for(const key of ['src','poster'])if(film[key]) {
          if(!film[key].startsWith(`projects/${p.slug}/`)||film[key].includes('..')||!/^[-a-zA-Z0-9_./]+$/.test(film[key]))errors.push(`影片资源路径无效: ${p.slug}/${key}`);
          else await localReference(film[key],resolve(root,'index.html'));
        }
      }
    }
    for(const item of p.catalogItems||[]) {
      if(!/^[a-z0-9-]+$/.test(item.id)||catalogIds.has(item.id)||!catalogGroupIds.has(item.group)||!item.title||!item.summary)errors.push(`分类作品字段无效: ${item.id}`);
      catalogIds.add(item.id);catalogGroups.add(item.group);
      if(!Array.isArray(item.tags)||!item.tags.length)errors.push(`分类标签为空: ${item.id}`);
      if(item.filmFirst&&!p.films?.length)errors.push(`分类缺少成片: ${item.id}`);
      if(item.entry.split('#')[0]!==p.entry)errors.push(`分类作品入口不属于原项目: ${item.id}`);
      for(const value of [item.title,item.summary,...item.tags])if(/[<>]/.test(value))errors.push(`分类文字不能包含 HTML: ${item.id}`);
      await localReference(item.image,resolve(root,'index.html'));
      if(item.coverVideo!==undefined) {
        if(typeof item.coverVideo!=='string'||!/^assets\/catalog\/disc-motion\/[a-z0-9-]+\.mp4$/.test(item.coverVideo))errors.push(`唱片视频路径无效: ${item.id}`);
        else await localReference(item.coverVideo,resolve(root,'index.html'));
      }
      if(item.entry.includes('#')) {
        const html=await readFile(resolve(root,p.entry),'utf8');
        if(!html.includes(`id="${item.entry.split('#')[1]}"`))errors.push(`分类章节不存在: ${item.id}`);
      }
    }
  }
  for(const group of catalogGroupIds)if(!catalogGroups.has(group))errors.push(`作品分类没有内容: ${group}`);
  let size=0,js=0,html=0;
  for(const file of files) {
    size+=(await stat(file)).size;
    const rel=relative(root,file);
    if(/(?:^|\/)(?:\.env(?:\..*)?|id_rsa|id_ed25519|.*\.(?:pem|key))$/.test(rel))errors.push(`不可发布敏感配置文件: ${rel}`);
    if(/\.(?:html|css|js|json)$/.test(file)) {
      const text=await readFile(file,'utf8');
      if(/-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----/.test(text))errors.push(`不可发布私钥: ${rel}`);
      if(extname(file)==='.js'){try{execFileSync(process.execPath,['--check',file],{stdio:'pipe'});js++;}catch{errors.push(`JavaScript 语法错误: ${rel}`);}}
      if(extname(file)==='.json'){try{JSON.parse(text);}catch{errors.push(`JSON 格式错误: ${rel}`);}}
      if(extname(file)==='.html') {
        html++;
        // Only actual tags; inline scripts may contain template strings with unrelated URLs.
        const clean=text.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,match=>match.slice(0,match.indexOf('>')+1));
        for(const tag of clean.matchAll(/<(?:img|script|link|source|video|audio|iframe|a)\b[^>]*>/gi))
          for(const attr of tag[0].matchAll(/\b(?:src|href|poster)\s*=\s*["']([^"']+)["']/gi))await localReference(attr[1],file);
      }
      if(extname(file)==='.css')for(const match of text.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi))await localReference(match[1],file);
    }
  }
  if(errors.length)throw Error(`检查失败 (${errors.length}):\n${[...new Set(errors)].join('\n')}`);
  console.log(`检查通过：${projects.length} 个项目，${html} 个页面，${js} 个脚本，${files.length} 个文件，${(size/1048576).toFixed(1)} MB。`);
  return {files,projects,size};
}
if(process.argv[1]?.endsWith('/check.mjs')||process.argv[1]==='scripts/check.mjs')await check();
