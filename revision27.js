(() => {
  const images=[...document.querySelectorAll('main img[data-fallback]')];
  const timers=new WeakMap();
  function fallback(img){
    clearTimeout(timers.get(img));
    if(img.complete&&img.naturalWidth)return;
    if(img.dataset.retried)return;
    img.dataset.retried='true';
    img.removeAttribute('srcset');img.removeAttribute('sizes');
    img.src=img.dataset.fallback;
  }
  function warm(img){
    img.loading='eager';
    if(!img.complete||!img.naturalWidth)timers.set(img,setTimeout(()=>fallback(img),8000));
  }
  images.forEach(img=>{
    img.addEventListener('error',()=>fallback(img));
    img.addEventListener('load',()=>clearTimeout(timers.get(img)));
  });
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(({target,isIntersecting})=>{if(isIntersecting){warm(target);observer.unobserve(target)}});
    },{rootMargin:'500px 0px'});
    images.forEach(img=>observer.observe(img));
  }else images.forEach(warm);
})();
