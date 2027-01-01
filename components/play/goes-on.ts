/** Marks a list while there is more of it below, so the styles can show that it goes on. Used as the ref of the list. */
export function goesOn(list: HTMLElement | null) {
  if (!list) return;
  const look = () => {
    list.toggleAttribute("data-more", list.scrollTop + list.clientHeight < list.scrollHeight - 8);
  };
  const size = new ResizeObserver(look);
  size.observe(list);
  list.addEventListener("scroll", look, { passive: true });
  return () => {
    size.disconnect();
    list.removeEventListener("scroll", look);
  };
}
