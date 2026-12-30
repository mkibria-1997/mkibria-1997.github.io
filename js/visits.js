/* Counts page views with GoatCounter (https://www.goatcounter.com). No cookies.
   1. Make a free account at https://www.goatcounter.com/signup and choose a code.
   2. Write the code between the quotes below. Empty quotes mean: do not count.
   Then change the line at the bottom of every page, which says that the site uses no trackers.
   Only you can see the numbers, at https://YOURCODE.goatcounter.com
   To leave out your own visits, open the site once in each browser you use with
   #toggle-goatcounter at the end of the address. */
{
  const CODE = '';

  // Count only on the real website, not on a preview or on my own computer.
  if (CODE && location.hostname === 'mkibria-1997.github.io') {
    window.goatcounter = { path: p => p.replace(/index\.html$/, '') };   // "/" and "/index.html" are the same page
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://gc.zgo.at/count.js';
    script.dataset.goatcounter = `https://${CODE}.goatcounter.com/count`;
    document.body.append(script);
  }
}
