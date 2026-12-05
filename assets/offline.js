(() => {
  const button = document.querySelector('#offline-download');
  if (!button) return;

  const short = document.documentElement.dataset.edition === 'short';
  const bundleName = short ? 'rita2026-30min-talk-offline' : 'rita2026-bridging-navigation-talk-offline';
  const slideCount = document.querySelectorAll('.slides > section').length;
  const videoCount = document.querySelectorAll('video').length;
  const assetAttributes = [
    ['img[data-src], video', ['data-src', 'poster']],
    ['link[rel="stylesheet"], link[rel="icon"]', ['href']],
    ['script[src]', ['src']],
  ];
  const readme = [
    'TOWARD EFFICIENT, SCALABLE, AND HUMAN-LIKE ROBOT NAVIGATION INTELLIGENCE — OFFLINE PRESENTATION',
    'Giseop Kim · RiTA 2026 · Daejeon',
    '',
    'Extract the entire ZIP and open index.html in a modern browser.',
    `Use the arrow keys or toolbar to navigate ${slideCount} slides and ${videoCount} videos.`,
    'The first arrow press on a video slide plays it. Press again to change slides.',
  ].join('\n');

  async function fetchAsset(path) {
    const response = await fetch(new URL(path, document.baseURI));
    if (!response.ok) throw new Error(path + ' returned HTTP ' + response.status);
    return response;
  }

  function getOfflineAssetPaths(offlineDocument) {
    const paths = new Set();
    for (const [selector, attributes] of assetAttributes) {
      for (const element of offlineDocument.querySelectorAll(selector)) {
        for (const attribute of attributes) {
          const path = element.getAttribute(attribute);
          if (path) paths.add(path);
        }
      }
    }
    return Array.from(paths);
  }

  async function prepareArchive() {
    const indexResponse = await fetchAsset(window.location.pathname);
    const offlineDocument = new DOMParser().parseFromString(await indexResponse.text(), 'text/html');
    offlineDocument.getElementById(button.id).remove();
    offlineDocument.getElementById('deck-edition-link')?.remove();
    const paths = getOfflineAssetPaths(offlineDocument);
    paths.push('vendor/fflate-LICENSE.txt');
    const entries = {
      [bundleName + '/index.html']: fflate.strToU8('<!doctype html>\n' + offlineDocument.documentElement.outerHTML),
      [bundleName + '/START-HERE.txt']: fflate.strToU8(readme),
    };
    const batchSize = 4;
    let loaded = 0;
    for (let start = 0; start < paths.length; start += batchSize) {
      await Promise.all(paths.slice(start, start + batchSize).map(async (path) => {
        const response = await fetchAsset(path);
        const filename = path.split(/[?#]/, 1)[0];
        entries[bundleName + '/' + filename] = new Uint8Array(await response.arrayBuffer());
        loaded += 1;
        button.textContent = 'Preparing ZIP · ' + Math.floor(loaded * 100 / paths.length) + '%';
      }));
    }
    return new Blob([fflate.zipSync(entries, {level: 0})], {type: 'application/zip'});
  }

  button.addEventListener('click', async () => {
    button.disabled = true;
    button.textContent = 'Preparing ZIP…';
    try {
      const archive = await prepareArchive();
      const url = URL.createObjectURL(archive);
      const link = document.createElement('a');
      link.href = url;
      link.download = bundleName + '.zip';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      button.textContent = 'Download offline';
    } catch (error) {
      console.error('Could not prepare the offline presentation:', error);
      button.textContent = 'Retry download';
    } finally {
      button.disabled = false;
    }
  });
})();
