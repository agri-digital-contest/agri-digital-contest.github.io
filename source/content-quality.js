(() => {
 const form=document.querySelector('.school-search');
 if(!form)return;
 const input=document.querySelector('#school-query'),region=document.querySelector('#school-region'),reset=document.querySelector('#school-reset');
 const cards=[...document.querySelectorAll('#content-body .award-card')];
 const normalize=s=>s.normalize('NFKC').toLocaleLowerCase('ja').trim();
 function filter(){
  const words=normalize(input.value).split(/\s+/).filter(Boolean);let count=0;
  cards.forEach(card=>{const text=normalize(card.dataset.search);const shown=words.every(w=>text.includes(w))&&(!region.value||card.dataset.region===region.value);card.hidden=!shown;const entry=card.closest('.award-entry');if(entry)entry.hidden=!shown;if(shown)count++});
  document.querySelectorAll('.award-course').forEach(course=>{course.hidden=![...course.querySelectorAll('.award-card')].some(card=>!card.hidden)});
  document.querySelector('.search-count').textContent='全'+cards.length+'校中 '+count+'校を表示';
  document.querySelector('.search-empty').hidden=count>0;
  reset.disabled=!input.value&&!region.value;
 }
 input.addEventListener('input',filter);region.addEventListener('change',filter);
 reset.onclick=()=>{input.value='';region.value='';filter();input.focus()};
 form.addEventListener('submit',event=>{event.preventDefault();filter()});
 filter();
})();
