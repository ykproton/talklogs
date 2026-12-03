// The cover and the interactive map share the same coordinates.
const researchMap = (() => {
  const stops = [
    ['判断', '建立判断', 50, 7], ['生意', '研究生意', 50, 27],
    ['行业', '看行业', 18, 48], ['企业', '看企业', 50, 48],
    ['财务', '读财务', 82, 48], ['价格', '理解价格', 50, 70],
    ['行动', '行动与修正', 50, 92]
  ];
  const lines = '<path d="M50 7V36 M18 48V39Q18 36 21 36H79Q82 36 82 39V48 M50 36V61 M18 48V58Q18 61 21 61H79Q82 61 82 58V48 M50 61V92"/><path class="reviewLine" d="M50 92 C-6 92 -6 7 50 7"/>';
  return function draw(mini, selected, last) {
    const dots = stops.map(([, ,x,y]) => '<circle cx="'+x+'" cy="'+y+'" r="2"/>').join('');
    const drawing = '<svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+lines+(mini?dots:'')+'</svg>';
    if (mini) return '<span class="mapMini" aria-hidden="true">'+drawing+'</span>';
    return '<nav class="mapDiagram" aria-label="投资研究路径">'+drawing+'<small class="reviewLabel">↗ 复盘</small>'+stops.map(([,label,x,y],i)=>
      '<a href="#map/n'+i+'" style="left:'+x+'%;top:'+y+'%"'+(i===selected?' aria-current="location"':'')+'>'+label+(i===last?'<i aria-label="上次读到这里"></i>':'')+'</a>').join('')+'</nav>';
  };
})();
