const page=document.querySelector('#page');
const slides=Array.from(document.querySelectorAll('.slides > section'));
const pageCount=slides.length;
const videoPages=new Set(Array.from(document.querySelectorAll('#videos option[value]'),option=>option.value).filter(Boolean));
const edition=document.documentElement.dataset.edition;
const previous=document.querySelector('#previous'),next=document.querySelector('#next');
const videoSelect=document.querySelector('#videos'),dialog=document.querySelector('#slide-list');
const deck=new Reveal(document.querySelector('.reveal'),{width:1920,height:1080,margin:.025,minScale:.05,maxScale:2,hash:true,hashOneBasedIndex:true,history:true,controls:false,progress:true,center:false,transition:'none',backgroundTransition:'none',view:'slide',scrollActivationWidth:null,viewDistance:2,autoPlayMedia:false,disableLayout:false,overview:false,keyboard:{70:()=>toggleFullscreen()}});
window.deck=deck;
const playedInVisit=new WeakSet();
function update(){
  const n=deck.getIndices().h+1;
  page.value=n;
  previous.disabled=n===1;
  next.disabled=n===pageCount;
  videoSelect.value=videoPages.has(String(n))?String(n):'';
  document.title=`Slide ${n} · Toward Efficient, Scalable, and Human-Like Robot Navigation Intelligence · ${edition==='short'?'30-minute edition':'Giseop Kim'} · RiTA 2026`;
  document.querySelectorAll('.thumb').forEach(b=>b.classList.toggle('active',Number(b.dataset.page)===n));
  const pending=Array.from(deck.getCurrentSlide()?.querySelectorAll('video')||[]).some(v=>!playedInVisit.has(v));
  const fragments=deck.availableFragments();
  const previousLabel=pending?'Play video, then previous slide':fragments.prev?'Hide the last lesson':'Previous slide';
  const nextLabel=pending?'Play video, then next slide':fragments.next?'Reveal the next lesson':'Next slide';
  previous.title=`${previousLabel} (←)`;
  next.title=`${nextLabel} (→)`;
  previous.setAttribute('aria-label',previousLabel);
  next.setAttribute('aria-label',nextLabel);
}
function go(n){n=Math.max(1,Math.min(pageCount,Math.round(Number(n)||1)));deck.slide(n-1);page.blur();}
async function toggleFullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){console.warn('Fullscreen unavailable',e.message)}}
function advance(direction){
  const current=deck.getCurrentSlide();
  const video=Array.from(current?.querySelectorAll('video')||[]).find(v=>!playedInVisit.has(v));
  if(video){
    playedInVisit.add(video);
    video.play().then(()=>{if(deck.getCurrentSlide()!==current)video.pause();}).catch(error=>{playedInVisit.delete(video);update();console.warn('Video could not start',error.message);});
    update();
    return;
  }
  if(direction<0)deck.prev();else deck.next();
}
previous.onclick=()=>advance(-1);next.onclick=()=>advance(1);
document.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||dialog.open||event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  event.preventDefault();event.stopImmediatePropagation();
  if(!event.repeat)advance(event.key==='ArrowLeft'?-1:1);
},true);
page.onchange=()=>go(page.value);page.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go(page.value);}};
videoSelect.onchange=()=>{if(videoSelect.value)go(videoSelect.value);videoSelect.blur()};
document.querySelector('#fullscreen').onclick=toggleFullscreen;
document.querySelector('#overview').onclick=()=>{dialog.showModal();document.querySelector('.thumb.active')?.scrollIntoView({block:'center'})};
document.querySelector('#close-list').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
const thumbs=document.querySelector('.thumbs');
slides.forEach((s,i)=>{const b=document.createElement('button');b.className='thumb';b.dataset.page=i+1;b.setAttribute('aria-label',`Go to slide ${i+1}`);const img=document.createElement('img');img.src=s.querySelector('.slide-image, .award-photo').dataset.src;img.loading='lazy';img.alt='';const label=document.createElement('span');label.textContent=`${i+1}${s.querySelector('video')?' · Video':''}`;const preview=document.createElement('div');preview.className='thumb-preview';preview.append(img);const heading=s.querySelector('.talk-title');if(heading){const caption=document.createElement('div');caption.className='title-thumb';caption.innerHTML=heading.innerHTML;preview.append(caption);}b.append(preview,label);b.onclick=()=>{go(i+1);dialog.close()};thumbs.append(b)});
document.querySelectorAll('video').forEach(v=>{v.addEventListener('play',()=>{if(v.closest('section')===deck.getCurrentSlide()){playedInVisit.add(v);update();}});v.addEventListener('keydown',e=>e.stopPropagation());v.addEventListener('pointerdown',e=>e.stopPropagation());});
deck.on('slidechanged',e=>{e.previousSlide?.querySelectorAll('video').forEach(v=>{v.pause();v.currentTime=0;playedInVisit.delete(v);});e.currentSlide.querySelectorAll('video').forEach(v=>playedInVisit.delete(v));update()});
deck.on('fragmentshown',update);
deck.on('fragmenthidden',update);
const toolbar=document.querySelector('.toolbar');
function fitToolbar(){document.querySelector('.reveal').style.bottom=`${toolbar.getBoundingClientRect().height}px`;deck.layout();}
new ResizeObserver(fitToolbar).observe(toolbar);
deck.initialize().then(()=>{update();fitToolbar()});
