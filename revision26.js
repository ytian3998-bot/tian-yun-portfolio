(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 650px)');
  const nativeBook = CSS.supports('animation-timeline: scroll(root block)') && CSS.supports('animation-range: 0px 450px');
  const hero = document.querySelector('.closing-book');
  const stage = hero.querySelector('.book-stage');
  const book = stage.querySelector('.field-book');
  const upper = book.querySelector('.book-upper');
  const front = upper.querySelector('.book-front');
  const nav = document.querySelector('.chapter-nav');
  const bar = document.querySelector('.progress');
  const sections = [...document.querySelectorAll('section.section')];
  const navLinks = [...nav.querySelectorAll('a')];
  const story = document.querySelector('.story-layout');
  const pages = [...story.querySelectorAll('.story-page')];
  const storyLinks = [...story.querySelectorAll('.story-index a')];
  const mini = document.createElement('nav');
  mini.className = 'mobile-story-nav';
  mini.setAttribute('aria-label', 'AI 网站案例步骤');
  ['01 业务流程','02 报价核对','03 导游匹配'].forEach((label,i) => {
    const a=document.createElement('a');a.href='#'+pages[i].id;a.textContent=label;mini.append(a);
  });
  story.insertBefore(mini,story.querySelector('.story-pages'));
  const miniLinks=[...mini.children];
  const anchors=pages.map(page=>{
    const anchor=document.createElement('span');anchor.className='story-anchor';anchor.setAttribute('aria-hidden','true');page.before(anchor);return anchor;
  });
  const clamp = n => Math.max(0,Math.min(1,n));
  let frame=0,measureFrame=0,layout=null,lastProgress=-1,lastSection=-1,lastStep=-1,nearBook=false;
  const pageProgress=pages.map(()=>-1);
  const absoluteTop=el=>el.getBoundingClientRect().top+scrollY;
  function measure(){
    measureFrame=0;
    // Keep the current fold when rotating the device. Changing the page's
    // height must not turn a half-closed cover back into an open one.
    const foldBeforeResize=layout&&layout.width!==innerWidth&&lastProgress>0&&
      scrollY<layout.stageTop-layout.top+layout.distance+80 ? lastProgress : null;
    // Geometry is sampled only after a size/content change, never in a scroll frame.
    const height=book.offsetHeight, upperHeight=upper.offsetHeight, viewport=innerHeight;
    const top=Math.min(24,(viewport-height)/2), distance=450;
    stage.style.setProperty('--book-height',height+'px');
    stage.style.setProperty('--book-collapse-space',Math.min(upperHeight*.6,320)+'px');
    stage.style.setProperty('--close-distance',distance+'px');
    stage.style.setProperty('--book-top',top+'px');
    pages.forEach(page=>{
      page.dataset.tall=String(small.matches&&page.offsetHeight>viewport-160);
      page.style.setProperty('--story-top','78px');
    });
    layout={width:innerWidth,viewport,height,upperHeight,top,distance,stageTop:absoluteTop(stage),heroEnd:absoluteTop(hero)+hero.offsetHeight,
      sectionTops:sections.map(absoluteTop),pageTops:anchors.map(absoluteTop),pageHeights:pages.map(p=>p.offsetHeight),
      storyStart:absoluteTop(story),storyEnd:absoluteTop(story)+story.offsetHeight,
      max:Math.max(1,document.documentElement.scrollHeight-viewport)};
    // Identical hinge and scroll range in every orientation. Modern browsers
    // drive these two transforms on their scroll timeline, without JS writes.
    stage.style.setProperty('--book-face-height',upperHeight+'px');
    stage.style.setProperty('--book-start',(layout.stageTop-top)+'px');
    stage.style.setProperty('--book-end',(layout.stageTop-top+distance)+'px');
    hero.classList.toggle('book-scroll-native',nativeBook&&!reduced.matches);
    if(nativeBook||reduced.matches){
      book.style.removeProperty('transform');upper.style.removeProperty('transform');
    }
    if(foldBeforeResize!==null&&!reduced.matches){
      scrollTo({top:layout.stageTop-top+distance*foldBeforeResize,behavior:'instant'});
    }
    lastProgress=-1;pageProgress.fill(-1);schedule();
  }
  function requestMeasure(){if(!measureFrame)measureFrame=requestAnimationFrame(measure);}
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  function update(){
    frame=0;if(!layout)return;
    const y=scrollY,l=layout;
    const near=y>l.stageTop-l.viewport&&y<l.heroEnd+l.viewport*.2;
    if(near!==nearBook){nearBook=near;hero.classList.toggle('motion-near',near&&!reduced.matches);}
    const p=reduced.matches?0:clamp((y+l.top-l.stageTop)/l.distance);
    if(p!==lastProgress){
      lastProgress=p;
      // Older browsers use the exact same curve, with cached geometry and
      // at most two transform writes per frame; no layout reads while scrolling.
      if(!nativeBook&&!reduced.matches){
        const e=p*p*(3-2*p);
        book.style.transform=`translate3d(0,${(-l.upperHeight*e).toFixed(2)}px,0) scale(${1-.08*e})`;
        upper.style.transform=`rotateX(${-180*e}deg)`;
      }
      stage.dataset.closed=String(p>.98);
    }
    nav.classList.toggle('cover-hidden',l.heroEnd-y>l.viewport*.55);
    bar.style.transform=`scaleX(${clamp(y/l.max).toFixed(5)})`;
    let section=0;
    l.sectionTops.forEach((top,i)=>{if(top-y<l.viewport*.4)section=i;});
    if(section!==lastSection){
      lastSection=section;
      navLinks.forEach((a,i)=>{a.classList.toggle('active',i===section);if(i===section)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
    }
    if(y+l.viewport<l.storyStart||y>l.storyEnd)return;
    let active=0;
    pages.forEach((page,i)=>{
      const naturalTop=l.pageTops[i]-y;
      if(naturalTop<l.viewport*.47)active=i;
      const progress=reduced.matches?0:clamp((naturalTop-100)/(l.viewport*.8));
      if(progress===pageProgress[i])return;
      pageProgress[i]=progress;
      page.classList.toggle('motion-near',progress>0&&progress<1&&!reduced.matches);
      page.style.transform=reduced.matches?'none':small.matches
        ?`translate3d(0,${(progress*26).toFixed(2)}px,0) rotate(${(progress*1.2).toFixed(2)}deg)`
        :`perspective(1400px) rotateY(${(progress*18).toFixed(2)}deg) rotateZ(${(progress*1.6).toFixed(2)}deg)`;
    });
    if(active!==lastStep){
      lastStep=active;
      [storyLinks,miniLinks].forEach(links=>links.forEach((a,i)=>{a.classList.toggle('current',i===active);if(i===active)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current');}));
    }
  }
  addEventListener('scroll',schedule,{passive:true});
  // Mobile browser chrome resizes visual height on every scroll. Ignore those
  // tiny changes; do remeasure an orientation or actual window-size change.
  let width=innerWidth,height=innerHeight;
  addEventListener('resize',()=>{if(innerWidth!==width||Math.abs(innerHeight-height)>140){width=innerWidth;height=innerHeight;requestMeasure();}});
  small.addEventListener('change',requestMeasure);reduced.addEventListener('change',requestMeasure);
  screen.orientation?.addEventListener('change',requestMeasure);
  const observer=new ResizeObserver(requestMeasure);
  [front,...pages,document.querySelector('main')].forEach(e=>observer.observe(e));
  document.fonts?.ready.then(requestMeasure);
  addEventListener('load',requestMeasure,{once:true});
  measure();
})();
