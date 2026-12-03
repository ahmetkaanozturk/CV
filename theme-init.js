// Hakkımda / İletişim sayfalarının gece-gündüz temasını sayfa çizilmeden önce ayarlar.
(function(){
  var m = new Date().getHours() * 60 + new Date().getMinutes();
  var autoTheme = (m < 360 || m >= 1155) ? "night" : "day";
  var theme = autoTheme;
  try { theme = localStorage.getItem("about-theme") || autoTheme; } catch (e) {}
  document.documentElement.className = "phase-" + theme;
})();
