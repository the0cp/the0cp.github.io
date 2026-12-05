if ('serviceWorker' in navigator) {
  const { searchParams } = new URL(document.currentScript.src);

  if (searchParams.get('register')) {
    const baseUrl = searchParams.get('baseurl') || '';
    navigator.serviceWorker.register(baseUrl + '/sw.min.js', { updateViaCache: 'none' });
  } else {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      for (const registration of registrations) {
        registration.unregister();
      }
    });
  }
}
