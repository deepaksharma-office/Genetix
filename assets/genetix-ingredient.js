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
      if (!targets.length) return;
      const abort = new AbortController();
      nav._gxiAbort = abort;
      const items = nav.querySelector('.gxi-nav__items');
      const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
      const getPageScroller = () => matchMedia('(min-width: 990px)').matches
        ? document.querySelector('.page-wrapper') ?? document.scrollingElement
        : document.scrollingElement;
      const setActive = (id) => {
        let activeLink = null;
        for (const link of links) {
          if (link.dataset.gxiTarget === id) {
            link.setAttribute('aria-current', 'location');
            activeLink = link;
          } else {
            link.removeAttribute('aria-current');
          }
        }
        if (!activeLink || !items) return;

        // Keep passive active-state updates confined to the horizontal nav scroller.
        const linkRect = activeLink.getBoundingClientRect();
        const itemsRect = items.getBoundingClientRect();
        let left = items.scrollLeft;
        if (linkRect.left < itemsRect.left) left += linkRect.left - itemsRect.left;
        else if (linkRect.right > itemsRect.right) left += linkRect.right - itemsRect.right;
        if (left !== items.scrollLeft) items.scrollTo({ left, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      };
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
          const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
          if (visible) setActive(visible.target.id);
        }, { rootMargin: '-20% 0px -65% 0px', threshold: [0, 0.2, 0.5] });
        targets.forEach((target) => observer.observe(target));
        nav._gxiObserver = observer;
      }
      nav.addEventListener('click', (event) => {
        const link = event.target.closest('[data-gxi-target]');
        if (!link) return;
        const target = document.getElementById(link.dataset.gxiTarget);
        if (!target) return;
        event.preventDefault();
        const navSection = nav.closest('.gx-nav');
        const header = document.querySelector('header-component');
        const headerHeight = header?.getBoundingClientRect().height ?? 0;
        const navOffset = navSection?.getBoundingClientRect().height ?? 0;
        const stickyTop = navSection ? Number.parseFloat(getComputedStyle(navSection).top) || 0 : 0;
        const scrollMargin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        const scroller = getPageScroller();
        const scrollerTop = scroller === document.scrollingElement ? 0 : scroller.getBoundingClientRect().top;
        const top = scroller.scrollTop + target.getBoundingClientRect().top - scrollerTop - headerHeight - navOffset - stickyTop - scrollMargin;
        scroller.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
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
