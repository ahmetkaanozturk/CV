// Şehir sahnesinin gün evresini (gece/şafak/gündüz/akşam) sayfa çizilmeden önce ayarlar.
(function(){
  var m = new Date().getHours() * 60 + new Date().getMinutes();
  var p = (m < 330 || m >= 1200) ? "night" : (m < 420 ? "dawn" : (m < 1125 ? "day" : "dusk"));
  document.documentElement.className = "phase-" + p;
})();

// Ekran ölçeği: sahne 1920x985 görüş alanına göre tasarlandı; büyük ekranlarda
// (2K, 4K, ultra geniş) aynı oranda büyür. styles.css "EKRAN ÖLÇEĞİ" bunu kullanır.
(function(){
  var root = document.documentElement;
  var set = function(){
    var w = window.innerWidth, h = window.innerHeight;
    var clamp = function(v){ return Math.max(1, Math.min(2.4, v)); };
    var ui = clamp(Math.min(w / 1920, h / 985));
    // Dikey büyük ekran (tablet): genişlik dar, yükseklik bol; sahne yüksekliğe göre büyür
    var sahne = h > w ? clamp(Math.max(ui, h / 1100)) : ui;
    root.style.setProperty("--sk-ui", ui.toFixed(3));
    root.style.setProperty("--sk", sahne.toFixed(3));
  };
  set();
  window.addEventListener("resize", set, { passive: true });
})();
