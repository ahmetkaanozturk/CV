// Şehir sahnesinin gün evresini (gece/şafak/gündüz/akşam) sayfa çizilmeden önce ayarlar.
(function(){
  var m = new Date().getHours() * 60 + new Date().getMinutes();
  var p = (m < 330 || m >= 1200) ? "night" : (m < 420 ? "dawn" : (m < 1125 ? "day" : "dusk"));
  document.documentElement.className = "phase-" + p;
})();
