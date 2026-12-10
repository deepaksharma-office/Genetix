(()=>{
  let revealObserver;
  const observeReveals = (root) => {
    const elements = root.querySelectorAll('[data-gxi-reveal]:not(.is-visible)');
    if (!elements.length) return;
    if (!('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }
    revealObserver ||= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    elements.forEach((element) => revealObserver.observe(element));
  };
  const init = (root = document) => {
    observeReveals(root);
    root.querySelectorAll('[data-gxi-faq]:not([data-gxi-faq-ready])').forEach((group) => {
      group.dataset.gxiFaqReady = 'true';
      group.addEventListener('toggle', (event) => {
        const item = event.target;
        if (item.tagName === 'DETAILS' && item.open && group.dataset.allowMultiple === 'false') {
          group.querySelectorAll('details[open]').forEach((other) => { if (other !== item) other.open = false; });
        }
      }, true);
    });
    root.querySelectorAll('[data-gxi-nav]:not([data-gxi-ready])').forEach((nav) => {
      nav.dataset.gxiReady = 'true';
      const links = [...nav.querySelectorAll('[data-gxi-target]')];
      const targets = links.map((link) => document.getElementById(link.dataset.gxiTarget)).filter(Boolean);
      if (!targets.length || !('IntersectionObserver' in window)) return;
      const abort = new AbortController();
      nav._gxiAbort = abort;
      const setActive = (id) => {
        for (const link of links) {
          if (link.dataset.gxiTarget === id) {
            link.setAttribute('aria-current', 'location');
            link.scrollIntoView({ block: 'nearest', inline: 'nearest' });
          } else link.removeAttribute('aria-current');
        }
      };
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      }, { rootMargin: '-20% 0px -65% 0px', threshold: [0, 0.2, 0.5] });
      targets.forEach((target) => observer.observe(target));
      nav._gxiObserver = observer;
      nav.addEventListener('click', (event) => {
        const link = event.target.closest('[data-gxi-target]');
        if (!link) return;
        const target = document.getElementById(link.dataset.gxiTarget);
        if (!target) return;
        event.preventDefault();
        target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', `#${target.id}`);
        setActive(target.id);
      }, { signal: abort.signal });
    });
  };
  document.documentElement.classList.add('gxi-motion-ready');
  document.addEventListener('DOMContentLoaded', () => init());
  document.addEventListener('shopify:section:load', (event) => init(event.target));
  document.addEventListener('shopify:section:unload', (event) => {
    event.target.querySelectorAll('[data-gxi-nav]').forEach((nav) => {
      nav._gxiObserver?.disconnect();
      nav._gxiAbort?.abort();
      delete nav.dataset.gxiReady;
    });
    event.target.querySelectorAll('[data-gxi-reveal]').forEach((element) => revealObserver?.unobserve(element));
  });
})();
