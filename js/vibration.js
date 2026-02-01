function vibrate() {
  if (navigator.vibrate) {
    navigator.vibrate(100);
  }
}

window.vibration = { vibrate };
