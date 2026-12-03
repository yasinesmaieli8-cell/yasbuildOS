(() => {
  'use strict';
  const shapes = {
    stairs: '<path d="M3 19h4v-4h4v-4h4V7h4V3h2"/>',
    concrete: '<path d="m4 8 8-4 8 4v8l-8 4-8-4z"/><path d="m4 8 8 4 8-4M12 12v8"/>',
    steel: '<path d="M5 4h14M5 20h14M8 4v16M16 4v16M8 8h8M8 16h8"/>',
    soil: '<path d="M3 10h18M5 14l2 2M10 14l2 2M15 14l2 2M4 19h16"/><path d="M7 4h10v6H7z"/>',
    wall: '<path d="M3 5h18v14H3zM3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
    slab: '<path d="M4 6h16v3H4zM6 9v9M18 9v9M3 18h18M8 13h8"/>',
    column: '<path d="M5 3h14v3H5zM5 18h14v3H5zM8 6v12M16 6v12M12 6v12"/>',
    ruler: '<path d="M4 7h16v10H4zM7 7v4M10 7v2M13 7v4M16 7v2"/>',
    beam: '<path d="M3 8h18v3H3zM6 11v6M18 11v6M4 19h4M16 19h4M10 14c1 2 3 2 4 0"/>',
    pile: '<path d="M4 7h16v3H4zM7 10v9l2 2 2-2v-9M14 10v9l2 2 2-2v-9"/>',
    pressure: '<path d="M5 4v16M5 20h14M8 7h8l-3-3M16 7l-3 3M8 14h11l-3-3M19 14l-3 3"/>',
    excavation: '<path d="M3 7h5l3 10h10M8 7l3-4h5M14 3l4 5M11 17l3 3M14 17l3 3"/>',
    paint: '<path d="M5 4h14v5H5zM12 9v3h5v3h-5v5H9v-5"/>',
    tile: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
    convert: '<path d="M4 8h14l-3-3M18 8l-3 3M20 16H6l3-3M6 16l3 3"/>',
    scale: '<path d="M12 3v18M5 6h14M6 6l-3 7h6zM18 6l-3 7h6zM8 21h8"/>',
    anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v13M5 13a7 7 0 0 0 14 0M3 13h4M17 13h4"/>',
    check: '<path d="M5 4h14v16H5zM8 9l2 2 4-4M8 15h8"/>',
    architecture: '<path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/>',
    plan: '<path d="M4 5h16v14H4zM4 10h16M9 5v5M13 10v9"/>',
    mix: '<path d="M6 5h12l-1 14H7zM4 5h16M9 10h6M9 14h6"/>',
    connection: '<path d="M5 5h6v6H5zM13 13h6v6h-6zM10 10l4 4M15 5h4v4h-4z"/>',
    bend: '<path d="M4 6v12M20 6v12M4 9c5 0 5 7 8 7s3-7 8-7M3 19h2M19 19h2"/>'
  };
  const categories = {'معماری و نازک‌کاری':'architecture','بتن':'concrete','فولاد':'steel','پی و خاک':'soil','برآورد و اجرا':'plan','ایمنی و مقررات':'check'};
  const tools = {
    'طراحی هوشمند راه‌پله':'stairs','محاسبه حجم و طرح اختلاط بتن':'mix','محاسبه وزن و تعداد میلگرد':'scale',
    'محاسبه پی نواری و منفرد':'soil','کنترل پایداری دیوار حائل':'wall','برآورد دیوار آجری و بلوکی':'wall',
    'محاسبه خیز و لنگر تیر فولادی':'beam','محاسبه بتن و میلگرد دال':'slab','برش پانچ دال':'slab',
    'طراحی ستون':'column','طرح اختلاط بتن':'mix','طول مهاری میلگرد':'anchor','کنترل خیز دال':'bend',
    'ظرفیت کششی اتصال':'connection','طراحی صفحه‌ستون':'column','کمانش عضو فشاری':'bend',
    'وزن مقاطع فولادی':'steel','ظرفیت باربری پی':'soil','نشست پی سطحی':'soil','طراحی شمع':'pile',
    'فشار جانبی خاک':'pressure','حجم خاک‌برداری':'excavation','متره آجرچینی':'wall',
    'محاسبه گچ و خاک':'wall','مقدار کاشی و سرامیک':'tile','رنگ‌آمیزی سطوح':'paint',
    'برنامه‌ریزی زمان‌بندی':'clock','تبدیل واحدهای مهندسی':'convert'
  };
  function svg(key) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (shapes[key] || shapes.check) + '</svg>';
  }
  globalThis.YasToolIcons = {tool: (name, category) => svg(tools[name] || categories[category]), category: category => svg(categories[category]), hasTool: name => Object.hasOwn(tools, name), hasCategory: category => Object.hasOwn(categories, category)};
})();
