export function observeScrollActivity(element) {
  if (!element) return;
  let timer;

  function scrolling() {
    element.dataset.scrolling = "true";
    clearTimeout(timer);
    timer = setTimeout(() => {
      delete element.dataset.scrolling;
    }, 1000);
  }

  element.addEventListener("scroll", scrolling, { passive: true });
  return () => {
    element.removeEventListener("scroll", scrolling);
    clearTimeout(timer);
    delete element.dataset.scrolling;
  };
}
