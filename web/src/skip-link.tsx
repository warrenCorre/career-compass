/** For keyboard users. Goes to the `<main id="main">` of the page. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="sr-only z-10 rounded-xl bg-green px-5 py-3 font-semibold text-white focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:px-5 focus:py-3"
    >
      Skip to the content
    </a>
  );
}
