// Applies the saved appearance before first paint. Loaded as a file because
// the desktop app's content security policy blocks inline scripts.
(function () {
  var theme = "light";
  try {
    var saved = localStorage.getItem("mia-theme");
    if (saved === "light" || saved === "dark") theme = saved;
    else if (matchMedia("(prefers-color-scheme: dark)").matches) theme = "dark";
  } catch (error) {
    // Storage or media queries are unavailable; keep light.
  }
  document.documentElement.dataset.theme = theme;
})();
