(async()=>{
'use strict';

const title = ['title', '名称'];
const body = ['body', '説明・本文', 'textarea'];
const website = ['url', 'リンク先URL', 'url'];
const photo = ['photo', '写真・ロゴのURL', 'url'];
const material = ['material', '資料URL', 'url'];
const date = ['date', '日付', 'date'];
const state = ['state', '状態', ['調整中', '予定', '確定', '実施済み', '公表済み', '中止']];
const division = ['division', '部門'];
const course = ['course', 'コース'];
const schema = {
  topSchools: ['トップの3校', []],
  overview: ['開催概要', [title, ['number', '開催回'], ['audience', '対象校・学科'], ['top', 'トップの案内文', 'textarea'], body]],
  divisions: ['部門・コース', [title, ['courses', 'コース名'], ['application', '募集の有無', ['募集あり', '募集なし', '調整中']], body, ['criteria', '審査基準', 'textarea'], ['method', '応募・審査方法', 'textarea']]],
  entries: ['募集・応募要項', [title, division, ['start', '募集開始日', 'date'], ['deadline', '締切日', 'date'], ['eligibility', '応募資格', 'textarea'], ['steps', '提出物・提出方法', 'textarea'], website, material, ['contact', '募集の問い合わせ先']]],
  schedule: ['日程・開催場所', [title, date, ['timing', '日程の補足（例：3月下旬）'], ['time', '時刻', 'time'], state, ['format', '開催形式', ['対面', 'オンライン', '併用']], ['venue', '施設・キャンパス'], ['room', '建物・部屋'], ['address', '住所・集合場所'], ['map', '地図URL', 'url'], ['online', '参加・配信URL', 'url'], ['onlineVisible', '参加・配信URLを表示', 'checkbox'], body]],
  news: ['新着情報・公表予定', [title, date, ['kind', '種別', ['お知らせ', '結果・代表校の公表', '資料・レポートの公開']], state, body, website]],
  representatives: ['都道府県代表校', [['title', '学校名'], ['region', '都道府県'], division, ['date', '公表日', 'date'], website, material, body]],
  awards: ['本審査結果・受賞校', [['title', '学校名'], ['region', '都道府県'], division, course, ['award', '賞名'], ['work', '作品名'], ['date', '公表日', 'date'], website, body, photo, material, ['comment', '審査コメント', 'textarea']]],
  stories: ['全国の学校の取り組み', [title, ['school', '学校名'], ['date', '掲載日', 'date'], body, photo, material, website, ['order', '表示順', 'number']]],
  ceremony: ['表彰式・副賞', [title, ['kind', '種別', ['参加案内', '表彰式レポート', '副賞', '副賞体験レポート']], ['scheduleRef', '関連日程', 'schedule'], body, photo, website, material]],
  organizations: ['主催・協賛・後援', [title, ['kind', '種別', ['主催', '協賛', '後援', '問い合わせ']], photo, website, ['contact', '連絡先'], ['order', '表示順', 'number']]],
  archive: ['過年度への切り替え', [title, ['start', 'トップに掲載する予定日', 'date'], ['end', 'アーカイブに移す予定日', 'date'], ['entryPolicy', '過年度の募集リンク', ['非表示', '記録として掲載']], body]],
};
const byId = id => document.getElementById(id);
const nodes = {
  year: byId('year'), sectionList: byId('sections'), form: byId('fields'),
  heading: byId('heading'), edition: byId('edition'), status: byId('status'),
  previewMode: byId('preview-mode'), previewLayout: byId('preview-layout'), preview: byId('preview'),
  createDialog: byId('create-dialog'), publishDialog: byId('publish-dialog'),
};
async function call(path,body){
 const res=await fetch(path,body?{method:'POST',headers:{'Content-Type':'application/json','X-Editor':'1'},body:JSON.stringify(body)}:{})
 const result=await res.json()
 if(!res.ok)throw Error(result.error)
 return result
}
byId('logout').onclick=async()=>{await call('/logout',{});location.reload()}
const data=await call('/data')
let year = Object.keys(data.drafts).sort().at(-1);
let section = 'topSchools';
let activeSlide = 0;
let listYear;

const defaultSchools = ['北海道帯広農業高等学校', '愛媛県立川之石高等学校', '大分県立久住高原農業高等学校'];
const defaultPhotos = ['preview-photos/fields.jpg', 'preview-photos/tractor.jpg', 'preview-photos/tractor.jpg'];

function awardsFor(editions) {
  return Object.fromEntries(Object.entries(editions).map(([edition, values]) => [edition, values.awards || []]));
}

function initializeEditions(editions, defaultSource = editions) {
  for (const [edition, values] of Object.entries(editions)) {
    (values.awards || []).forEach((award, index) => award.id ||= edition + '-award-' + (index + 1));
  }
  for (const [edition, values] of Object.entries(editions)) {
    if (values.topSchools) continue;
    const awards = defaultSource['2025']?.awards || [];
    const defaults = edition === '2026';
    values.topSchools = defaultSchools.map((name, index) => ({
      awardId: defaults ? awards.find(award => award.title === name)?.id || '' : '',
      background: '',
      intro: defaults ? [
        '学校の公式Webサイトを独自に審査。',
        '循環型肥料の開発とドローンによる自動散布を組み合わせた、持続可能な柑橘農業モデル。',
        '感性を共有財産化するスマート農業 ～サフランから始まる2050年の農業モデル～',
      ][index] : '',
    }));
  }
}

initializeEditions(data.drafts);


function topSlots() {
  const edition = data.drafts[year];
  edition.topSchools ??= Array.from({length: 3}, () => ({awardId: '', intro: '', background: ''}));
  return edition.topSchools;
}

function awardChoices(catalog) {
  return Object.entries(catalog).sort(([a], [b]) => b.localeCompare(a)).flatMap(([edition, awards]) =>
    awards.filter(award => award.title).map(award => ({award, edition}))
  );
}

function renderTopFields() {
  const slots = topSlots();
  const explanation = element('p', '1〜3枠目に表示する学校を選びます。学校名・賞名・作品名・公式サイトは受賞校データを使います。紹介文と背景写真はトップ専用です。');
  explanation.className = 'dim';
  nodes.form.replaceChildren(explanation);
  const choices = awardChoices(awardsFor(data.drafts));
  for (const [index, slot] of slots.entries()) {
    const box = element('fieldset');
    box.append(element('legend', (index + 1) + '枠目'));
    const label = element('label');
    label.className = 'field';
    label.append(element('span', '紹介する学校'));
    const select = element('select');
    select.append(new Option('学校を選ぶ', ''));
    for (const {award, edition} of choices) {
      select.append(new Option(edition + '年度｜' + award.title + (award.visible ? '' : '（下書き）'), award.id));
    }
    if (slot.awardId && !choices.some(({award}) => award.id === slot.awardId)) {
      select.append(new Option('参照先なし・学校を選び直してください', slot.awardId));
    }
    select.value = slot.awardId;
    select.addEventListener('change', () => {
      const existing = slots.findIndex((other, i) => i !== index && select.value && other.awardId === select.value);
      if (existing !== -1) {
        [slots[index], slots[existing]] = [slots[existing], slots[index]];
        activeSlide = index;
        renderTopFields();
        nodes.form.querySelectorAll('select')[index]?.focus();
      } else {
        if (slot.awardId !== select.value) {
          slot.awardId = select.value;
          slot.intro = '';
          slot.background = '';
          delete slot.attachments;
        }
        activeSlide = index;
        renderTopFields();
        nodes.form.querySelectorAll('select')[index]?.focus();
      }
      nodes.status.textContent = '掲載順・紹介校を変更しました。下書き保存で残せます。';
      nodes.previewLayout.value = 'slides';
      renderPreview();
    });
    label.append(select);
    const grid = element('div');
    grid.className = 'inputs';
    grid.append(field(slot, ['intro', 'トップ専用の短い紹介文', 'textarea']), field(slot, ['background', 'トップ専用の背景写真URL', 'url']));
    box.append(label, grid, attachmentField(slot, true));
    nodes.form.append(box);
  }
  const jump = element('button', '学校・賞の情報を編集する');
  jump.type = 'button';
  jump.className = 'quiet';
  jump.addEventListener('click', () => {
    const selected = choices.find(({award}) => award.id === slots[activeSlide]?.awardId);
    if (selected) {
      year = selected.edition;
      renderYears();
    }
    section = 'awards';
    nodes.previewLayout.value = 'list';
    listYear = year;
    render();
  });
  nodes.form.append(jump);
}

function schoolContent(container, award, edition, intro = '') {
  const awardLine = [edition + '年度', award.division, award.course, award.award].filter(Boolean).join(' / ');
  container.append(element('p', awardLine), element('h3', award.title));
  if (award.work) container.append(element('p', award.work));
  if (intro) container.append(element('p', intro));
  const url = safeUrl(award.url);
  if (url) {
    const link = element('a', '学校の公式サイトを見る');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    container.append(link);
  }
}

function renderSchoolPreview(source, live) {
  const catalog = live ? awardsFor(data.published) : awardsFor(data.drafts);
  const choices = awardChoices(catalog).filter(({award}) => !live || award.visible);
  if (nodes.previewLayout.value === 'list') {
    const select = element('select');
    select.setAttribute('aria-label', '受賞校一覧の年度');
    const editions = Object.keys(catalog).filter(edition => catalog[edition].length || edition === year).sort().reverse();
    const firstFeatured = choices.find(({award}) => award.id === source.topSchools?.[0]?.awardId)?.edition;
    listYear = editions.includes(listYear) ? listYear : firstFeatured || year;
    select.append(...editions.map(edition => new Option(edition + '年度', edition)));
    select.value = listYear || '';
    select.addEventListener('change', () => {
      listYear = select.value;
      renderPreview();
    });
    nodes.preview.append(element('h2', '受賞校一覧'), select);
    const records = choices.filter(({edition}) => edition === listYear);
    if (!records.length) nodes.preview.append(element('p', '受賞校が登録されていません。'));
    for (const {award, edition} of records) {
      const item = element('article');
      schoolContent(item, award, edition);
      nodes.preview.append(item);
    }
    return;
  }

  const controls = element('div');
  controls.className = 'slide-controls';
  const slides = element('div');
  slides.className = 'slide-preview';
  slides.setAttribute('aria-label', 'トップ掲載順');
  slides.tabIndex = 0;
  for (let index = 0; index < 3; index++) {
    const slot = source.topSchools?.[index] || {};
    const entry = choices.find(({award}) => award.id === slot.awardId);
    const card = element('article');
    card.className = 'slide-card';
    const photo = thumbnail(slot.attachments?.[0]) || safeUrl(slot.background) || defaultPhotos[index];
    const image = element('img');
    image.alt = '';
    image.className = 'slide-photo';
    image.src = photo;
    card.append(image);
    const copy = element('div');
    copy.className = 'slide-copy';
    copy.append(element('small', (index + 1) + '枠目'));
    if (entry) {
      schoolContent(copy, entry.award, entry.edition, slot.intro);
      if (!entry.award.visible) copy.append(element('small', '受賞校が下書きのため公開時は非表示'));
    } else {
      copy.append(element('h3', '学校が選ばれていません'));
    }
    card.append(copy);
    slides.append(card);
    const button = element('button', (index + 1) + '枠目');
    button.type = 'button';
    button.className = 'quiet';
    button.addEventListener('click', () => {
      activeSlide = index;
      slides.scrollTo({top: card.offsetTop, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
    controls.append(button);
  }
  nodes.preview.append(element('h2', 'トップのスライド'), controls, slides);
  const active = slides.children[activeSlide];
  if (active) slides.scrollTop = active.offsetTop;
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

const fileLimit = 5 * 1024 ** 2
function thumbnail(file) {
  const ext = file?.name.split('.').pop().toLowerCase()
  if (!['jpg','jpeg','png','webp'].includes(ext)) return ''
  return 'data:image/' + (ext === 'jpg' ? 'jpeg' : ext) + ';base64,' + file.bytes
}

function attachmentField(record, background = false) {
  const wrapper = element('div')
  wrapper.className = 'attachments'
  const files = record.attachments || []
  const label = element('strong', background ? '背景写真を添付' : '画像・資料を添付')
  wrapper.append(label, element('small', (background ? '画像1枚' : '画像・PDF・Word（.docx）を複数選択可') + '。1件5MB、全年度合計8MBまで。添付画像をURLより優先します。'))
  function picker(title, index) {
    const input = element('input')
    input.type = 'file'
    input.multiple = !background && index === undefined
    input.accept = '.jpg,.jpeg,.png,.webp' + (background ? '' : ',.pdf,.docx')
    input.hidden = true
    const button = element('button', title)
    button.type = 'button'
    button.className = 'quiet'
    button.onclick = () => input.click()
    input.onchange = async () => {
      if (!input.files.length || busy) return
      busy = true
      const workspace = document.querySelector('.workspace')
      workspace.inert = true
      try {
        const selected = [...input.files]
        if (selected.some(f => f.size > fileLimit || !f.size) ||
            selected.reduce((n,f) => n + f.size, 0) > 8 * 1024 ** 2) throw Error('容量を確認してください。1件5MB、合計8MBまでです。')
        const batch = []
        for (const file of selected) {
          if (!input.accept.split(',').includes('.' + file.name.split('.').pop().toLowerCase())) throw Error('対応していない形式です。')
          const bytes = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result.split(',')[1])
            reader.onerror = () => reject(Error('読み込めませんでした。'))
            reader.readAsDataURL(file)
          })
          batch.push({name: file.name, bytes})
        }
        if (index === undefined) files.push(...batch)
        else files[index] = batch[0]
        refresh()
      } catch (error) {
        nodes.status.textContent = error.message
      } finally {
        busy = false
        workspace.inert = false
        input.value = ''
      }
    }
    const pair = element('span')
    pair.append(input, button)
    return pair
  }
  function refresh() {
    record.attachments = files
    wrapper.replaceWith(attachmentField(record, background))
    nodes.status.textContent = '添付を変更しました。「下書き保存」で共有できます。'
    renderPreview()
  }
  files.forEach((file, index) => {
    const row = element('div')
    const src = thumbnail(file)
    if (src) {
      const image = element('img')
      image.src = src
      image.alt = file.name
      row.append(image)
    }
    const remove = element('button', '削除')
    remove.type = 'button'
    remove.className = 'quiet'
    remove.onclick = () => { files.splice(index, 1); refresh() }
    row.append(element('span', file.name), picker('差し替え', index), remove)
    wrapper.append(row)
  })
  if (!background || !files.length) wrapper.append(picker(background ? '写真を選ぶ' : 'ファイルを選ぶ'))
  return wrapper
}

let busy=false
async function save(message,publish=false){
 if(busy)return
 busy=true
 document.querySelector('.workspace').inert=true
 nodes.status.textContent='GitHubに保存しています…'
 try{
  const result=await call('/data',{drafts:data.drafts,sha:data.sha,publish})
  Object.assign(data,result)
  nodes.status.textContent=message
  if(publish){
   const a=element('a',' 配信状況を確認')
   a.href='https://github.com/agri-digital-contest/agri-digital-contest.github.io/actions';a.target='_blank'
   nodes.status.append(a);nodes.previewMode.value='published';renderPreview()
  }
 }catch(e){nodes.status.textContent=e.message}
 finally{busy=false;document.querySelector('.workspace').inert=false}
}
function yearRecords() {
  return data.drafts[year][section] ??= [];
}

function renderYears() {
  nodes.year.replaceChildren(...Object.keys(data.drafts).sort().reverse().map(value => new Option(value + '年度', value)));
  nodes.year.value = year;
}

function renderSections() {
  nodes.sectionList.replaceChildren(...Object.entries(schema).map(([key, [label]]) => {
    const button = element('button', label);
    if (key === section) button.setAttribute('aria-current', 'true');
    button.addEventListener('click', () => {
      section = key;
      if (key === 'awards') { nodes.previewLayout.value = 'list'; listYear = year; }
      if (key === 'topSchools') nodes.previewLayout.value = 'slides';
      render();
    });
    return button;
  }));
}

function field(record, [key, label, type]) {
  const wrapper = element('label');
  wrapper.className = 'field' + (type === 'textarea' ? ' wide' : '');
  wrapper.append(element('span', label));
  const input = element(type === 'textarea' ? 'textarea' : type === 'schedule' || Array.isArray(type) ? 'select' : 'input');
  if (type === 'schedule') {
    const dates = (data.drafts[year].schedule || []).filter(row => row.title).map(row => row.title);
    input.replaceChildren(new Option('関連日程を選ぶ', ''), ...[...new Set(dates)].map(value => new Option(value, value)));
  } else if (Array.isArray(type)) {
    input.replaceChildren(new Option('未設定', ''), ...type.map(value => new Option(value, value)));
  } else if (type !== 'textarea') {
    input.type = type || 'text';
  }
  if (type === 'checkbox') input.checked = !!record[key];
  else input.value = record[key] ?? '';
  input.addEventListener('input', () => {
    record[key] = type === 'checkbox' ? input.checked : input.value;
    nodes.status.textContent = '変更があります。下書き保存でGitHubに残せます。';
    if (nodes.previewMode.value === 'draft') renderPreview();
  });
  wrapper.append(input);
  return wrapper;
}

function renderForm() {
  if (section === 'topSchools') {
    renderTopFields();
    return;
  }
  const records = yearRecords();
  nodes.form.replaceChildren();
  for (const [index, record] of records.entries()) {
    const group = element('fieldset');
    group.append(element('legend', '項目 ' + (index + 1)));
    const grid = element('div');
    grid.className = 'inputs';
    grid.append(...schema[section][1].map(spec => field(record, spec)), field(record, ['visible', '公開データに表示', 'checkbox']));
    const remove = element('button', 'この項目を削除');
    remove.type = 'button';
    remove.className = 'quiet remove';
    remove.addEventListener('click', () => {
      records.splice(index, 1);
      nodes.status.textContent = '項目を下書きから削除しました。';
      render();
    });
    if (section === 'entries' && year === '2026') {
      grid.append(field(record, ['replaceOriginals', '既存の応募資料3点を非表示にし、添付した資料に入れ替える', 'checkbox']))
    }
    group.append(grid, attachmentField(record), remove);
    nodes.form.append(group);
  }
  const add = element('button', '＋ 項目を追加');
  add.type = 'button';
  add.className = 'quiet';
  add.addEventListener('click', () => {
    records.push(section === 'awards' ? {id: crypto.randomUUID(), visible: false} : {visible: false});
    nodes.status.textContent = '項目を追加しました。';
    render();
    nodes.form.querySelector('fieldset:last-of-type input')?.focus();
  });
  nodes.form.append(add);
}

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function scheduleLabel(record) {
  if (['中止', '実施済み', '公表済み'].includes(record.state)) return record.state;
  const today = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Tokyo'}).format(new Date());
  const month = record.date ? record.date.slice(0, 7) : record.timing?.match(/^(\d{4})年(\d{1,2})月/)?.slice(1).map((part, index) => index ? part.padStart(2, '0') : part).join('-');
  if ((record.date && record.date < today) || (month && month < today.slice(0, 7))) return '過去の日程';
  if (month === today.slice(0, 7)) return '今月の予定';
  if (month) return '今後の予定';
  return record.state || '';
}

function renderPreview() {
  const live = nodes.previewMode.value === 'published';
  const source = live ? data.published[year] : data.drafts[year];
  const schools = section === 'topSchools' || section === 'awards';
  nodes.previewLayout.hidden = !schools;
  nodes.preview.replaceChildren(element('h2', year + '年度 ' + schema[section][0]));
  if (!source) {
    nodes.preview.append(element('p', 'この年度の公開データはまだありません。'));
    return;
  }
  if (schools) {
    nodes.preview.replaceChildren();
    renderSchoolPreview(source, live);
    return;
  }
  const records = (source[section] || []).filter(row => !live || row.visible);
  if (records.length === 0) nodes.preview.append(element('p', '表示できる項目はありません。'));
  const fields = schema[section][1];
  for (const record of [...records].sort((a, b) => Number(a.order || 0) - Number(b.order || 0))) {
    const article = element('article');
    article.append(element('h3', record.title || '名称未入力'));
    if (!record.visible) article.append(element('small', '下書き・公開時は非表示'));
    if (section === 'schedule') {
      const status = scheduleLabel(record);
      if (status) article.append(element('p', status));
    }
    for (const [key, label, type] of fields) {
      if (key === 'title' || !record[key] || (key === 'online' && !record.onlineVisible)) continue;
      const value = record[key];
      if (type === 'url') {
        const url = safeUrl(value);
        if (!url) continue;
        if (key === 'photo') {
          const image = element('img');
          image.src = url;
          image.alt = record.title ? record.title + 'の掲載画像' : '掲載画像';
          article.append(image);
        } else {
          const container = element('p');
          const link = element('a', label);
          link.href = url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          container.append(link);
          article.append(container);
        }
      } else {
        article.append(element('p', type === 'checkbox' ? label : label + '　' + value));
      }
    }
    if (section === 'ceremony' && record.scheduleRef) {
      const event = source.schedule?.find(row => row.title === record.scheduleRef && (!live || row.visible));
      if (event) article.append(element('p', [event.date || event.timing, event.time, event.venue, event.room].filter(Boolean).join('　')));
    }
    nodes.preview.append(article);
  }
}

function render() {
  nodes.heading.textContent = schema[section][0];
  nodes.edition.textContent = year + '年度';
  renderSections();
  renderForm();
  renderPreview();
}

nodes.status.textContent = 'GitHub｜' + data.login + '　下書きは担当者間で共有されます。';
nodes.form.addEventListener('submit', event => event.preventDefault());
nodes.year.addEventListener('change', () => {
  year = nodes.year.value;
  listYear = year;
  activeSlide = 0;
  nodes.status.textContent = year + '年度を表示中';
  render();
});
nodes.previewMode.addEventListener('change', renderPreview);
nodes.previewLayout.addEventListener('change', renderPreview);
byId('save').addEventListener('click', () => save('下書きを保存しました。'));
byId('new-year').addEventListener('click', () => {
  byId('create-year').value = String(Math.max(...Object.keys(data.drafts).map(Number)) + 1);
  byId('create-error').textContent = '';
  nodes.createDialog.showModal();
});
byId('cancel-create').addEventListener('click', () => nodes.createDialog.close());
byId('create-form').addEventListener('submit', event => {
  event.preventDefault();
  const next = byId('create-year').value;
  if (Object.hasOwn(data.drafts, next)) {
    byId('create-error').textContent = 'この年度はすでにあります。';
    return;
  }
  const previous = data.drafts[year];
  const overview = (previous.overview || []).map(({title, audience}) => ({title, audience, visible: false}));
  const divisions = structuredClone(previous.divisions || []).map(row => ({...row, visible: false}));
  data.drafts[next] = {overview, divisions};
  year = next;
  section = 'overview';
  nodes.previewMode.value = 'draft';
  nodes.createDialog.close();
  save(year + '年度の下書きを作成しました。');
  renderYears();
  render();
});
byId('publish').addEventListener('click', () => {
 const lines=[]
 for(const [y,v] of Object.entries(data.drafts))for(const [k,spec] of Object.entries(schema)){
  const old=data.published[y]?.[k]||[],next=(v[k]||[]).filter(r=>k==='topSchools'||r.visible)
  for(let i=0;i<Math.max(old.length,next.length);i++){
   const a=old[i]||{},b=next[i]||{}
   for(const f of new Set([...Object.keys(a),...Object.keys(b)])){
    if (f === 'attachments') {
     const names = list => list?.map(file => file.name).join('、') || 'なし'
     if (JSON.stringify(a[f]) !== JSON.stringify(b[f])) {
       lines.push(y + '年度 ' + spec[0] + ' ' + (i+1) + '件目 添付変更：' + names(a[f]) + ' → ' + names(b[f]))
     }
     continue
    }
    if (f === 'replaceOriginals' && !!a[f] !== !!b[f]) { lines.push(b[f] ? '既存の応募資料3点を非表示にします' : '既存の応募資料の表示設定を変更します'); continue }
    if(a[f]!==b[f])lines.push(y+' '+spec[0]+' '+(i+1)+'件目 '+(spec[1].find(x=>x[0]===f)?.[1]||f)+'：'+(a[f]??'なし')+' → '+(b[f]??'なし'))
   }
  }
 }
 byId('changes').textContent=lines.join('\n')||'公開対象の差分なし'
 nodes.publishDialog.showModal()
});
byId('cancel-publish').addEventListener('click', () => nodes.publishDialog.close());
byId('publish-form').addEventListener('submit', event => {
  event.preventDefault();
  nodes.publishDialog.close()
  save('GitHubに保存しました。配信完了はActionsで確認してください。',true)
});
renderYears();
render();

})().catch(e=>document.getElementById('status').textContent=e.message)