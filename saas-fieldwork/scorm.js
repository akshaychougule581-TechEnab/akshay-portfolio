/* SCORM 1.2 runtime. This function runs inside the isolated course frame. */
function createScormApi(saved, report) {
  const values = {
    'cmi.core.student_id':'portfolio-learner',
    'cmi.core.student_name':'Technical Learner',
    'cmi.core.lesson_location':'',
    'cmi.core.credit':'credit',
    'cmi.core.lesson_status':'not attempted',
    'cmi.core.entry':saved['cmi.core.exit'] === 'suspend' ? 'resume' : saved['cmi.core.lesson_status'] ? '' : 'ab-initio',
    'cmi.core.score.raw':'',
    'cmi.core.score.min':'',
    'cmi.core.score.max':'',
    'cmi.core.total_time':'0000:00:00.00',
    'cmi.core.lesson_mode':'normal',
    'cmi.core.exit':'',
    'cmi.core.session_time':'0000:00:00.00',
    'cmi.suspend_data':'',
    'cmi.launch_data':'',
    'cmi.comments':'',
    'cmi.comments_from_lms':'',
    'cmi.student_data.mastery_score':'',
    'cmi.student_data.max_time_allowed':'',
    'cmi.student_data.time_limit_action':'',
    'cmi.student_preference.audio':'0',
    'cmi.student_preference.language':'',
    'cmi.student_preference.speed':'0',
    'cmi.student_preference.text':'0'
  };
  const children = {
    'cmi.core':'student_id,student_name,lesson_location,credit,lesson_status,entry,score,total_time,lesson_mode,exit,session_time',
    'cmi.core.score':'raw,min,max',
    'cmi.student_data':'mastery_score,max_time_allowed,time_limit_action',
    'cmi.student_preference':'audio,language,speed,text',
    'cmi.objectives':'id,score,status',
    'cmi.interactions':'id,objectives,time,type,correct_responses,weighting,student_response,result,latency'
  };
  const descriptions = {
    0:'No error',101:'General exception',201:'Invalid argument error',
    202:'Element cannot have children',203:'Element is not an array',
    301:'Not initialized',401:'Not implemented error',
    402:'Invalid set value, element is a keyword',403:'Element is read only',
    404:'Element is write only',405:'Incorrect data type'
  };
  const readOnly = /^(cmi\.core\.(student_id|student_name|credit|entry|total_time|lesson_mode)|cmi\.launch_data|cmi\.comments_from_lms|cmi\.student_data\.)/;
  const writeOnly = /^cmi\.(core\.(exit|session_time)$|interactions\.\d+\.(?!.*\._count$))/;
  const record = /^cmi\.(objectives\.\d+\.(id|status|score\.(raw|min|max))|interactions\.\d+\.(id|time|type|weighting|student_response|result|latency|objectives\.\d+\.id|correct_responses\.\d+\.pattern))$/;
  const countable = /^cmi\.(objectives|interactions(\.\d+\.(objectives|correct_responses))?)$/;
  const statuses = ['passed','completed','failed','incomplete','browsed','not attempted'];
  Object.entries(saved).forEach(([name,value]) => {
    if ((Object.hasOwn(values,name) || record.test(name)) && !['cmi.core.entry','cmi.core.session_time','cmi.core.exit'].includes(name)) values[name] = value;
  });
  let status = 'new';
  let error = '0';
  const result = (code, value = 'false') => {error = String(code);return value;};
  function persist() {report({...values});}
  function duration(value) {
    const [h,m,s] = value.split(':').map(Number);
    return Math.round((h*3600 + m*60 + s)*100);
  }
  function formatTime(cs) {
    const h = Math.floor(cs/360000), m = Math.floor(cs/6000)%60;
    return [String(h).padStart(4,'0'),String(m).padStart(2,'0'),((cs%6000)/100).toFixed(2).padStart(5,'0')].join(':');
  }
  return Object.freeze({
    LMSInitialize(arg) {
      if(arg !== '') return result(201);
      if(status !== 'new') return result(101);
      status = 'active';
      return result(0,'true');
    },
    LMSFinish(arg) {
      if(status !== 'active') return result(301);
      if(arg !== '') return result(201);
      values['cmi.core.total_time'] = formatTime(duration(values['cmi.core.total_time']) + duration(values['cmi.core.session_time']));
      if(values['cmi.core.lesson_status'] === 'not attempted') values['cmi.core.lesson_status'] = 'completed';
      persist();
      status = 'finished';
      return result(0,'true');
    },
    LMSGetValue(name) {
      if(status !== 'active') return result(301,'');
      if(typeof name !== 'string' || !name) return result(201,'');
      if(writeOnly.test(name)) return result(404,'');
      if(name.endsWith('._children')) {
        const base = name.slice(0,-10);
        return Object.hasOwn(children,base) ? result(0,children[base]) : result(202,'');
      }
      if(name.endsWith('._count')) {
        const base = name.slice(0,-7);
        if(!countable.test(base)) return result(203,'');
        const indices = new Set(Object.keys(values).filter(key => key.startsWith(base+'.')).map(key => key.slice(base.length+1).split('.')[0]));
        return result(0,String(indices.size));
      }
      if(Object.hasOwn(values,name)) return result(0,values[name]);
      return record.test(name) ? result(0,'') : result(401,'');
    },
    LMSSetValue(name, content) {
      if(status !== 'active') return result(301);
      if(typeof name !== 'string' || !name) return result(201);
      if(/\._(count|children)$/.test(name)) return result(402);
      if(readOnly.test(name)) return result(403);
      if(!Object.hasOwn(values,name) && !record.test(name)) return result(401);
      const value = String(content);
      if(value.length > (name === 'cmi.suspend_data' ? 4096 : name === 'cmi.core.lesson_location' ? 255 : 4096)) return result(405);
      if((name.endsWith('.status') || name.endsWith('.lesson_status')) && !statuses.includes(value)) return result(405);
      if(name === 'cmi.core.exit' && !['','time-out','suspend','logout'].includes(value)) return result(405);
      if(name === 'cmi.core.session_time' && !/^\d{2,4}:[0-5]\d:[0-5]\d(\.\d{1,2})?$/.test(value)) return result(405);
      if(/\.score\.(raw|min|max)$/.test(name) && (!/^-?\d+(\.\d+)?$/.test(value) || Number(value) < 0 || Number(value) > 100)) return result(405);
      if(record.test(name) && !Object.hasOwn(values,name) && Object.keys(values).length >= 512) return result(101);
      values[name] = value;
      return result(0,'true');
    },
    LMSCommit(arg) {
      if(status !== 'active') return result(301);
      if(arg !== '') return result(201);
      persist();
      return result(0,'true');
    },
    LMSGetLastError() {return error;},
    LMSGetErrorString(code) {return descriptions[code] ?? '';},
    LMSGetDiagnostic(code) {return descriptions[code || error] ?? '';}
  });
}

const scorm = {course:null, launches:[], active:null};
const scormDecoder = new TextDecoder();
const direct = (node,name) => [...(node?.children ?? [])].filter(child => child.localName === name);
const scormTitle = (node,fallback) => direct(node,'title')[0]?.textContent.trim() || fallback;

function packagePath(value, base='') {
  const url = new URL(value,'https://scorm.invalid/' + base);
  if(url.origin !== 'https://scorm.invalid') throw Error('External package files are unavailable.');
  return decodeURIComponent(url.pathname.slice(1));
}

function readScormManifest(source, files) {
  const xml = new DOMParser().parseFromString(source,'application/xml');
  const root = xml.documentElement;
  if(xml.querySelector('parsererror') || root.localName !== 'manifest') throw Error('imsmanifest.xml could not be parsed.');
  const metadata = direct(root,'metadata')[0];
  const version = direct(metadata,'schemaversion')[0]?.textContent.trim() ?? '';
  const resources = direct(direct(root,'resources')[0],'resource');
  if(!/^1\.2(?:\s|$)/.test(version)) throw Error('This player accepts packages that declare SCORM 1.2.');
  const organizations = direct(root,'organizations')[0];
  const options = direct(organizations,'organization');
  const organization = options.find(item => item.getAttribute('identifier') === organizations.getAttribute('default')) ?? options[0];
  const byId = new Map(resources.map(resource => [resource.getAttribute('identifier'),resource]));
  const launches = [];
  for(const item of organization?.getElementsByTagNameNS('*','item') ?? []) {
    const resource = byId.get(item.getAttribute('identifierref'));
    if(!resource) continue;
    const type = [...resource.attributes].find(attribute => attribute.localName.toLowerCase() === 'scormtype')?.value.toLowerCase();
    const href = resource.getAttribute('href');
    if(type !== 'sco' || !href) continue;
    const bases = [root,resource.parentElement,resource].map(node => node.getAttributeNS('http://www.w3.org/XML/1998/namespace','base')).filter(Boolean);
    const location = bases.reduce((url,base) => new URL(base,url),new URL('https://scorm.invalid/'));
    const target = new URL(href,location);
    const path = packagePath(target.href);
    if(!Object.hasOwn(files,path) || !/\.html?$/i.test(path)) continue;
    const metadataValue = name => direct(item,name)[0]?.textContent.trim() ?? '';
    launches.push({
      path,title:scormTitle(item,path),id:item.getAttribute('identifier') ?? String(launches.length),
      data:metadataValue('dataFromLMS'),mastery:metadataValue('masteryscore'),
      maxTime:metadataValue('maxtimeallowed'),timeAction:metadataValue('timelimitaction')
    });
  }
  if(!launches.length) throw Error('The default organization has no supported HTML SCO entry points.');
  return {title:scormTitle(organization,'SCORM course'),launches};
}

function scormStorageKey(index) {
  return 'launchpad-scorm-12:' + scorm.course.digest + ':' + index;
}
function readScormProgress(index) {
  try {return JSON.parse(localStorage.getItem(scormStorageKey(index))) ?? {};} catch {return {};}
}

async function importScorm(file) {
  if(file.size > 25 * 1024 * 1024) throw Error('Select a ZIP package under 25 MB.');
  const bytes = await file.arrayBuffer();
  let unpacked = 0;
  let entries = 0;
  const files = fflate.unzipSync(new Uint8Array(bytes),{filter(entry) {
    unpacked += entry.originalSize;
    entries++;
    if(unpacked > 75 * 1024 * 1024 || entries > 2000) throw Error('The expanded ZIP exceeds the player’s size or file limit.');
    return !entry.name.endsWith('/') && !entry.name.split('/').some(part => ['..','__proto__','constructor'].includes(part));
  }});
  if(!Object.hasOwn(files,'imsmanifest.xml')) throw Error('Place imsmanifest.xml at the root of the ZIP package.');
  const manifest = readScormManifest(scormDecoder.decode(files['imsmanifest.xml']),files);
  const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b => b.toString(16).padStart(2,'0')).join('');
  return {...manifest,files,digest:academyPackageDigestAliases.get(digest) ?? digest};
}

const scormMime = {
  js:'text/javascript',css:'text/css',json:'application/json',png:'image/png',jpg:'image/jpeg',
  jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',ico:'image/x-icon',
  mp3:'audio/mpeg',ogg:'audio/ogg',mp4:'video/mp4',webm:'video/webm',woff:'font/woff',woff2:'font/woff2'
};
function scormDocument(course, launch, saved, ticket) {
  const cache = new Map();
  function asset(reference,base) {
    if(!reference || reference.startsWith('#') || reference.startsWith('data:')) return reference;
    let path;
    try {path = packagePath(reference,base);} catch {return '';}
    if(cache.has(path)) return cache.get(path);
    const bytes = Object.hasOwn(course.files,path) ? course.files[path] : null;
    if(!bytes) return '';
    const type = scormMime[path.split('.').pop().toLowerCase()];
    if(!type) return '';
    cache.set(path,'');
    let url;
    if(type === 'text/css') {
      url = 'data:text/css;charset=utf-8,' + encodeURIComponent(rewriteCss(scormDecoder.decode(bytes),path));
    } else {
      let binary = '';
      for(let i=0;i<bytes.length;i+=16384) binary += String.fromCharCode(...bytes.subarray(i,i+16384));
      url = 'data:' + type + ';base64,' + btoa(binary);
    }
    cache.set(path,url);
    return url;
  }
  function rewriteCss(css,base) {
    return css.replace(/url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi,(_match,_quote,value) => 'url("' + asset(value.trim(),base) + '")');
  }
  const template = document.createElement('template');
  template.innerHTML = scormDecoder.decode(course.files[launch.path]);
  template.content.querySelectorAll('base,meta,iframe,object,embed').forEach(node => node.remove());
  template.content.querySelectorAll('script[src],link[href],img[src],source[src],audio[src],video[src],video[poster],a[href],style,[style],[srcset]').forEach(node => {
    if(node.matches('a[href]') && !node.getAttribute('href').startsWith('#')) node.removeAttribute('href');
    if(node.matches('style')) node.textContent = rewriteCss(node.textContent,launch.path);
    if(node.hasAttribute('style')) node.setAttribute('style',rewriteCss(node.getAttribute('style'),launch.path));
    node.removeAttribute('srcset');
    for(const attribute of ['src','href','poster']) {
      if(!node.hasAttribute(attribute) || node.matches('a')) continue;
      const rewritten = asset(node.getAttribute(attribute),launch.path);
      if(rewritten) node.setAttribute(attribute,rewritten);
      else if(node.matches('script,link')) node.remove();
      else node.removeAttribute(attribute);
    }
  });
  const initial = {
    ...saved,
    'cmi.launch_data':launch.data,
    'cmi.student_data.mastery_score':launch.mastery,
    'cmi.student_data.max_time_allowed':launch.maxTime,
    'cmi.student_data.time_limit_action':launch.timeAction
  };
  const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
  const api = '<script>window.API=(' + createScormApi.toString() + ')(' + json(initial) +
    ',value=>parent.postMessage({type:"launchpad-scorm",ticket:' + json(ticket) + ',value},"*"));</' + 'script>';
  const policy = "default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data:; font-src data:; media-src data:; base-uri 'none'; form-action 'none'";
  return '<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy + '">' + api + '</head><body>' + template.innerHTML + '</body></html>';
}

function updateScormStatus(view,index,notice='') {
  const progress = readScormProgress(index);
  const status = progress['cmi.core.lesson_status'] || 'not attempted';
  const score = progress['cmi.core.score.raw'];
  view.querySelector('#scorm-progress').textContent = 'Status: ' + status +
    (score === undefined || score === '' ? '' : ' · Score: ' + score) +
    (progress['cmi.core.lesson_location'] ? ' · Bookmark saved' : '') + (notice ? ' · ' + notice : '');
}

function renderScorm(view, packageId) {
  scorm.active = null;
  view.innerHTML = '<h1>SCORM player</h1><p class="muted">Import a SCORM 1.2 ZIP to launch its lessons and track attempts in this browser.</p>' +
    '<section class="sheet"><form id="scorm-import"><label for="scorm-file"><strong>SCORM package</strong></label><div class="toolbar">' +
    '<input required id="scorm-file" type="file" accept=".zip,application/zip"><button class="primary">Import package</button>' +
    '<a class="btn" href="scorm-demo.zip" download>Download sample ZIP</a></div></form>' +
    '<p id="scorm-import-status" role="status"></p><div id="scorm-launch"></div></section>' +
    '<p class="muted scorm-limits">This player supports self-contained packages with HTML entry points and embedded or directly referenced assets. Open the same academy course or reimport the same ZIP to resume a saved attempt.</p>';
  const form = view.querySelector('#scorm-import');
  const status = view.querySelector('#scorm-import-status');
  const panel = view.querySelector('#scorm-launch');
  function showPackage() {
    panel.innerHTML = '<h2 id="scorm-title"></h2><div class="toolbar"><select aria-label="Course lesson"></select>' +
      '<button class="primary" id="scorm-play">Launch lesson</button></div><p id="scorm-progress" role="status"></p><div id="scorm-frame"></div>';
    panel.querySelector('#scorm-title').textContent = scorm.course.title;
    const select = panel.querySelector('select');
    scorm.course.launches.forEach((lesson,index) => select.add(new Option(lesson.title,index)));
    select.onchange = () => {
      scorm.active = null;
      panel.querySelector('#scorm-frame').replaceChildren();
      updateScormStatus(view,Number(select.value));
    };
    panel.querySelector('#scorm-play').onclick = () => {
      const index = Number(select.value);
      const lesson = scorm.course.launches[index];
      const frame = document.createElement('iframe');
      frame.title = lesson.title;
      frame.referrerPolicy = 'no-referrer';
      // Let course JavaScript receive submit events. The document CSP blocks form navigation.
      frame.setAttribute('sandbox','allow-scripts allow-forms');
      const ticket = crypto.randomUUID();
      frame.srcdoc = scormDocument(scorm.course,lesson,readScormProgress(index),ticket);
      panel.querySelector('#scorm-frame').replaceChildren(frame);
      scorm.active = {frame,ticket,index,key:scormStorageKey(index),view};
    };
    updateScormStatus(view,0);
  }
  form.onsubmit = async event => {
    event.preventDefault();
    const file = form.querySelector('input').files[0];
    const button = form.querySelector('button');
    button.disabled = true;
    status.textContent = 'Reading package…';
    try {
      const course = await importScorm(file);
      if(!form.isConnected) return;
      scorm.active = null;
      scorm.course = course;
      status.textContent = 'Package imported.';
      showPackage();
    } catch(error) {
      status.textContent = 'Import failed. ' + error.message;
    } finally {
      button.disabled = false;
    }
  };
  const academyPackage = academyScormPackages.get(packageId);
  if (academyPackage) {
    const importButton = form.querySelector('button');
    importButton.disabled = true;
    status.textContent = 'Loading academy course…';
    fetch('integrations/packages/' + academyPackage)
      .then(response => {
        if (!response.ok) throw Error('The course package could not be loaded.');
        return response.blob();
      })
      .then(importScorm)
      .then(course => {
        if (!form.isConnected) return;
        scorm.course = course;
        status.textContent = 'Academy course ready.';
        showPackage();
      })
      .catch(error => { status.textContent = error.message; })
      .finally(() => { importButton.disabled = false; });
  } else if(scorm.course) showPackage();
}

window.addEventListener('message', event => {
  const active = scorm.active;
  const payload = event.data;
  if(!active || !active.frame.isConnected || event.source !== active.frame.contentWindow ||
    event.origin !== 'null' || payload?.type !== 'launchpad-scorm' || payload.ticket !== active.ticket) return;
  if(!payload.value || typeof payload.value !== 'object') return;
  const entries = Object.entries(payload.value);
  if(entries.length > 512 || entries.some(([key,value]) => !/^cmi\.[a-z0-9_.]+$/i.test(key) ||
    key.length > 100 || typeof value !== 'string' || value.length > 4096)) return;
  try {
    localStorage.setItem(active.key,JSON.stringify(Object.fromEntries(entries)));
    updateScormStatus(active.view,active.index,'Saved');
  } catch {
    updateScormStatus(active.view,active.index,'Browser storage unavailable');
  }
});
