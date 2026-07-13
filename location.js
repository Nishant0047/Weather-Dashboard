export function isGeolocationSupported() {
  return typeof navigator !== 'undefined' && 'geolocation' in navigator;
}

export function getCurrentCoords({ timeoutMs = 10000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!isGeolocationSupported()) {
      reject(new Error('Geolocation isn\u2019t supported in this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
      },
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(new Error('Location access was denied. Enable it in your browser settings to use this.'));
            break;
          case error.POSITION_UNAVAILABLE:
            reject(new Error('Your location isn\u2019t available right now.'));
            break;
          case error.TIMEOUT:
            reject(new Error('Finding your location took too long. Try again.'));
            break;
          default:
            reject(new Error('Couldn\u2019t determine your location.'));
        }
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 5 * 60 * 1000 },
    );
  });
}
