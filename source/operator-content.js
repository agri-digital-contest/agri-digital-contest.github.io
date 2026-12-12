(() => {
  const id = new URLSearchParams(location.search).get('section') || 'guide';
  const template = document.getElementById('page-' + id) || document.getElementById('page-guide');
  const article = document.querySelector('#content-body');
  article.append(template.content.cloneNode(true));
  const current = template.id.replace('page-', '');
  document.querySelectorAll('[data-section="' + current + '"]').forEach(link => link.setAttribute('aria-current', 'page')); 
  const pageHeading = article.querySelector('h2');
  if (pageHeading) { const h1 = document.createElement('h1'); h1.innerHTML = pageHeading.innerHTML; pageHeading.replaceWith(h1); }
  article.querySelectorAll('h3,h4').forEach(heading => {
    const next = document.createElement(heading.tagName === 'H3' ? 'h2' : 'h3');
    for (const attr of heading.attributes) next.setAttribute(attr.name, attr.value);
    next.innerHTML = heading.innerHTML; heading.replaceWith(next);
  });
  // The fragment target exists only after the selected template is rendered.
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target && article.contains(target)) {
      requestAnimationFrame(() => target.scrollIntoView());
    }
  }
  document.title = (article.querySelector('h1')?.textContent || 'コンテンツ') + ' | 農業デジタルコンテスト';
  const dialog = document.querySelector('#content-dialog'), body = document.querySelector('#detail-body');
  let trigger;
  function show(html, button) { trigger = button; body.innerHTML = html; dialog.removeAttribute('aria-label'); dialog.removeAttribute('aria-labelledby'); const heading = body.querySelector('h2'); if (heading) { heading.id = 'school-detail-title'; dialog.setAttribute('aria-labelledby', heading.id); } else dialog.setAttribute('aria-label', '掲載資料'); dialog.showModal(); document.body.style.overflow = 'hidden'; }
  function close() { dialog.close(); }
  document.querySelector('.dialog-close').onclick = close;
  dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => { document.body.style.overflow = ''; trigger?.focus(); });
  let records;
  async function school(button) {
    button.disabled = true;
    try {
      if (!records) { const response = await fetch('content-awards.json'); if (!response.ok) throw new Error(); records = await response.json(); }
      const a = records[+button.dataset.school];
      show('<div class="dialog-image"><img src="assets/' + a.img + '" alt="' + a.school + ' 掲載資料"></div><div class="dialog-copy"><span class="eyebrow">2025年度 / ' + (a.group === 'web' ? 'ホームページ部門' : 'スマート農業部門') + '</span><h2>' + a.school + '</h2><p>' + a.award + '</p>' + (a.summary ? '<section class="school-summary"><h3>取り組みの紹介</h3><p>' + a.summary + '</p><small>掲載資料の要約 / 審査コメントとは異なります。</small></section>' : '') + '<div class="evaluation"><h3>評価ポイント</h3><p>この学校の審査コメントは掲載準備中です。</p></div><a class="external" href="' + a.url + '" target="_blank" rel="noopener">学校のウェブサイトを見る（別タブ）</a><p class="source-note">2025年度の受賞情報・掲載資料</p><a class="source-link" href="https://www.agri-platform.org/index.html" target="_blank" rel="noopener">コンテスト掲載元（別タブ）</a></div>', button);
      if (typeof a.evaluation === 'string' && a.evaluation.trim()) {
        body.querySelector('.evaluation p').textContent = a.evaluation;
        if (a.evaluationAuthor) {
          const attribution = document.createElement('small');
          attribution.textContent = a.evaluationAuthor;
          body.querySelector('.evaluation').append(attribution);
        }
      }
    } catch { show('<p>掲載資料を読み込めませんでした。ページを再読み込みしてください。</p>', button); }
    finally { button.disabled = false; }
  }
  article.querySelectorAll('[data-school]').forEach(button => button.onclick = () => school(button));
  article.querySelectorAll('[data-view]').forEach(button => button.onclick = () => {
    article.querySelectorAll('[data-view]').forEach(other => { other.classList.toggle('selected', other === button); other.setAttribute('aria-pressed', String(other === button)); });
    article.querySelector('.placeholder-label').textContent = button.dataset.view + 'の結果';
  });
  const ceremony = article.querySelector('[data-ceremony]');
  if (ceremony) {
    const img = document.createElement('img'); img.src = 'assets/DSC00761.JPG'; img.alt = '現サイト掲載の表彰式の集合写真'; img.className = 'ceremony-inline'; ceremony.before(img);
    ceremony.onclick = () => show('<img class="ceremony-full" src="assets/DSC00761.JPG" alt="表彰式の集合写真">', ceremony);
  }
  const story = article.querySelector('#story-preview');
  if (story) story.onclick = () => show('<div class="story-demo"><h2>学校の取り組み</h2><div class="story-photo-placeholder">活動写真を大きく掲載</div><h3>学校名・特集タイトル</h3><p>活動の概要を簡潔に記載。</p><div class="story-columns"><div><h3>取り組みの内容</h3><p>課題・工夫・成果を紹介。</p></div><div><h3>学生の声</h3><p>取り組んだ学生のコメントを掲載。</p></div></div><small>掲載内容は選定後に入力。</small></div>', story);
})();
