document.addEventListener('DOMContentLoaded', () => {
  // ==========================================
  // 0. ระบบเปลี่ยน THEME & สลับหน้า VIEW (3 โหมด)
  // ==========================================
  const themes = [
    { id: 'abyssal',  label: 'ABYSSAL' },
    { id: 'phosphor', label: 'PHOSPHOR' },
    { id: 'amber',    label: 'AMBER CRT' },
    { id: 'titanium', label: 'TITANIUM' }
  ];

  let currentThemeIdx = 0;
  const savedThemeId = localStorage.getItem('seiko_labs_theme');
  if (savedThemeId) {
    const idx = themes.findIndex(t => t.id === savedThemeId);
    if (idx !== -1) currentThemeIdx = idx;
  }

  function getVarColor(varName) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim() || '#38bdf8';
  }

  function applyTheme(idx) {
    const t = themes[idx];
    document.documentElement.setAttribute('data-theme', t.id);
    const themeLabel = document.getElementById('themeLabel');
    if (themeLabel) themeLabel.textContent = t.label;
    localStorage.setItem('seiko_labs_theme', t.id);
    if (typeof refreshTableVisuals === 'function') refreshTableVisuals();
    if (typeof renderBondCanvas === 'function') renderBondCanvas();
  }

  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      playSynthSound('pop');
      currentThemeIdx = (currentThemeIdx + 1) % themes.length;
      applyTheme(currentThemeIdx);
    });
  }

  const tabTableBtn = document.getElementById('tabTableBtn');
  const tabSandboxBtn = document.getElementById('tabSandboxBtn');
  const tabBondBtn = document.getElementById('tabBondBtn');

  const tableView = document.getElementById('tableView');
  const sandboxView = document.getElementById('sandboxView');
  const bondView = document.getElementById('bondView');

  function switchMainView(viewName) {
    playSynthSound('pop');
    if (tabTableBtn) tabTableBtn.classList.toggle('active', viewName === 'table');
    if (tabSandboxBtn) tabSandboxBtn.classList.toggle('active', viewName === 'sandbox');
    if (tabBondBtn) tabBondBtn.classList.toggle('active', viewName === 'bond');

    if (tableView) tableView.classList.toggle('hidden', viewName !== 'table');
    if (sandboxView) sandboxView.classList.toggle('hidden', viewName !== 'sandbox');
    if (bondView) bondView.classList.toggle('hidden', viewName !== 'bond');

    if (viewName === 'table') {
      document.body.classList.remove('sandbox-active');
    } else {
      document.body.classList.add('sandbox-active');
      if (viewName === 'sandbox') resizeFx();
      if (viewName === 'bond') {
        setTimeout(() => resizeBondCanvas(), 30);
      }
    }
  }

  if (tabTableBtn) tabTableBtn.addEventListener('click', () => switchMainView('table'));
  if (tabSandboxBtn) tabSandboxBtn.addEventListener('click', () => switchMainView('sandbox'));
  if (tabBondBtn) tabBondBtn.addEventListener('click', () => switchMainView('bond'));

  // ==========================================
  // 1. ระบบเสียงสังเคราะห์
  // ==========================================
  let audioCtx = null;
  function playSynthSound(type = 'pop', customFreq = 480) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      if (type === 'merge') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.16);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'split') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(210, now + 0.09);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.linearRampToValueAtTime(110, now + 0.1);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(customFreq, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.04);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      }
    } catch (e) {}
  }

  // ==========================================
  // 2. ฐานข้อมูลธาตุ 118 ตัว + VALENCE & EXPANDED OCTET
  // ==========================================
  const categories = {
    all:        { label: 'ทั้งหมด', varName: '--accent' },
    nonmetal:   { label: 'อโลหะ', varName: '--cat-nonmetal' },
    noble:      { label: 'ก๊าซเฉื่อย', varName: '--cat-noble' },
    alkali:     { label: 'โลหะแอลคาไล', varName: '--cat-alkali' },
    alkaline:   { label: 'โลหะแอลคาไลน์เอิร์ท', varName: '--cat-alkaline' },
    metalloid:  { label: 'กึ่งโลหะ', varName: '--cat-metalloid' },
    post:       { label: 'โลหะหลังทรานซิชัน', varName: '--cat-post' },
    transition: { label: 'โลหะทรานซิชัน', varName: '--cat-transition' },
    lanthanide: { label: 'แลนทาไนด์', varName: '--cat-lanthanide' },
    actinide:   { label: 'แอกทิไนด์', varName: '--cat-actinide' }
  };

  const elementsData = [
    [1,"H","Hydrogen","ไฮโดรเจน","1.008","nonmetal",1,1,"ธาตุที่เบาที่สุดและมีมากที่สุดในเอกภพ เป็นเชื้อเพลิงหลักของดวงอาทิตย์และดาวฤกษ์"],
    [2,"He","Helium","ฮีเลียม","4.0026","noble",18,1,"ก๊าซเฉื่อยที่เบากว่าอากาศ ใช้บรรจุลูกโป่งและใช้หล่อเย็นแม่เหล็กในเครื่อง MRI"],
    [3,"Li","Lithium","ลิเทียม","6.94","alkali",1,2,"โลหะที่เบาที่สุด ใช้ทำแบตเตอรี่ลิเทียมไอออนในมือถือและแท็บเล็ต"],
    [4,"Be","Beryllium","เบริลเลียม","9.0122","alkaline",2,2,"โลหะน้ำหนักเบาแต่แข็งแกร่งมาก ใช้ทำชิ้นส่วนยานอวกาศและกล้องโทรทรรศน์เจมส์ เวบบ์"],
    [5,"B","Boron","โบรอน","10.81","metalloid",13,2,"ใช้ทำแก้วทนความร้อน (Pyrex) และเป็นส่วนประกอบสำคัญในชุดเกราะกันกระสุน"],
    [6,"C","Carbon","คาร์บอน","12.011","nonmetal",14,2,"หัวใจสำคัญของสิ่งมีชีวิตทุกชนิด พบได้ทั้งในรูปเพชรที่แข็งที่สุดและแกรไฟต์ในไส้ดินสอ"],
    [7,"N","Nitrogen","ไนโตรเจน","14.007","nonmetal",15,2,"ก๊าซที่มีมากที่สุดในชั้นบรรยากาศโลก (ประมาณ 78%) ใช้ทำปุ๋ยและไนโตรเจนเหลวแช่แข็ง"],
    [8,"O","Oxygen","ออกซิเจน","15.999","nonmetal",16,2,"ก๊าซจำเป็นต่อการหายใจของสิ่งมีชีวิต และช่วยให้เกิดการเผาไหม้"],
    [9,"F","Fluorine","ฟลูออรีน","18.998","nonmetal",17,2,"ธาตุที่ว่องไวต่อปฏิกิริยาเคมีมากที่สุด ใช้ผสมในยาสีฟัน (ฟลูออไรด์) เพื่อป้องกันฟันผุ"],
    [10,"Ne","Neon","นีออน","20.180","noble",18,2,"ก๊าซเฉื่อยที่เปล่งแสงสีส้มแดงสดใสเมื่อปล่อยกระแสไฟฟ้าผ่าน ใช้ทำป้ายไฟนีออน"],
    [11,"Na","Sodium","โซเดียม","22.990","alkali",1,3,"โลหะอ่อนที่ทำปฏิกิริยารุนแรงกับน้ำ เมื่อรวมกับคลอรีนจะได้เกลือแกง (NaCl)"],
    [12,"Mg","Magnesium","แมกนีเซียม","24.305","alkaline",2,3,"โลหะน้ำหนักเบาที่เผาไหม้ให้แสงสว่างจ้ามาก ใช้ทำพลุไฟและโครงสร้างแล็ปท็อป"],
    [13,"Al","Aluminium","อะลูมิเนียม","26.982","post",13,3,"โลหะที่พบมากที่สุดบนเปลือกโลก น้ำหนักเบา ไม่เป็นสนิม ใช้ทำกระป๋องและตัวเครื่องบิน"],
    [14,"Si","Silicon","ซิลิคอน","28.085","metalloid",14,3,"หัวใจสำคัญของวงการคอมพิวเตอร์ ใช้ผลิตชิปประมวลผล (CPU) และแผงโซลาร์เซลล์"],
    [15,"P","Phosphorus","ฟอสฟอรัส","30.974","nonmetal",15,3,"พบใน DNA และกระดูกของมนุษย์ ใช้ทำหัวไม้ขีดไฟและปุ๋ยการเกษตร"],
    [16,"S","Sulfur","กำมะถัน","32.06","nonmetal",16,3,"อโลหะสีเหลือง พบมากบริเวณภูเขาไฟ ใช้ทำดินปืน ยางรถยนต์ และกรดซัลฟิวริก"],
    [17,"Cl","Chlorine","คลอรีน","35.45","nonmetal",17,3,"ก๊าซสีเขียวอมเหลือง ใช้ฆ่าเชื้อโรคในน้ำประปาและสระว่ายน้ำ"],
    [18,"Ar","Argon","อาร์กอน","39.948","noble",18,3,"ก๊าซเฉื่อยที่พบมากที่สุดในอากาศ (เกือบ 1%) ใช้บรรจุในหลอดไฟเพื่อป้องกันไส้หลอดขาด"],
    [19,"K","Potassium","โพแทสเซียม","39.098","alkali",1,4,"แร่ธาตุสำคัญที่พบมากในกล้วย ช่วยควบคุมการทำงานของเส้นประสาทและกล้ามเนื้อ"],
    [20,"Ca","Calcium","แคลเซียม","40.078","alkaline",2,4,"ส่วนประกอบหลักของกระดูก ฟัน เปลือกหอย และหินปูน"],
    [21,"Sc","Scandium","สแคนเดียม","44.956","transition",3,4,"ใช้ผสมอะลูมิเนียมเพื่อทำเฟรมจักรยานแข่งและไม้เบสบอลน้ำหนักเบาพิเศษ"],
    [22,"Ti","Titanium","ไทเทเนียม","47.867","transition",4,4,"แข็งแกร่งเท่าเหล็กแต่เบากว่า 45% ไม่เป็นสนิม ร่างกายไม่ต่อต้าน จึงใช้ทำข้อต่อเทียม"],
    [23,"V","Vanadium","วาเนเดียม","50.942","transition",5,4,"ใช้ผสมเหล็กกล้าเพื่อเพิ่มความเหนียวและความทนทาน ทำประแจและเพลาเครื่องยนต์"],
    [24,"Cr","Chromium","โครเมียม","51.996","transition",6,4,"โลหะเงางาม ใช้ชุบกันสนิมบนชิ้นส่วนรถยนต์และเป็นส่วนผสมหลักของสเตนเลส"],
    [25,"Mn","Manganese","แมงกานีส","54.938","transition",7,4,"ช่วยเพิ่มความแข็งแกร่งให้เหล็กกล้า และใช้ในถ่านไฟฉายอัลคาไลน์"],
    [26,"Fe","Iron","เหล็ก","55.845","transition",8,4,"โลหะที่มนุษย์ใช้งานมากที่สุดในโลก และเป็นส่วนประกอบของฮีโมโกลบินในเลือด"],
    [27,"Co","Cobalt","โคบอลต์","58.933","transition",9,4,"ใช้ทำแม่เหล็กกำลังสูง แบตเตอรี่รถยนต์ไฟฟ้า และให้สีน้ำเงินสดในงานเซรามิก"],
    [28,"Ni","Nickel","นิกเกิล","58.693","transition",10,4,"โลหะทนการกัดกร่อน ใช้ทำเหรียญกษาปณ์และแบตเตอรี่"],
    [29,"Cu","Copper","ทองแดง","63.546","transition",11,4,"นำไฟฟ้าและความร้อนได้ดีเยี่ยม ใช้ทำสายไฟและแผงวงจรอิเล็กทรอนิกส์"],
    [30,"Zn","Zinc","สังกะสี","65.38","transition",12,4,"ใช้เคลือบเหล็กป้องกันสนิม (เหล็กกัลวาไนซ์) และช่วยเสริมภูมิคุ้มกันในร่างกาย"],
    [31,"Ga","Gallium","แกลเลียม","69.723","post",13,4,"โลหะที่มีจุดหลอมเหลวต่ำมาก (29.7°C) แค่วางบนฝ่ามือก็ละลายกลายเป็นของเหลวได้"],
    [32,"Ge","Germanium","เจอร์เมเนียม","72.630","metalloid",14,4,"สารกึ่งตัวนำยุคแรกที่ใช้สร้างทรานซิสเตอร์ และใช้ทำเลนส์กล้องอินฟราเรด"],
    [33,"As","Arsenic","สารหนู","74.922","metalloid",15,4,"กึ่งโลหะที่เป็นพิษร้ายแรง แต่ใช้ในปริมาณน้อยเพื่อผลิตชิปความเร็วสูงและเลเซอร์"],
    [34,"Se","Selenium","ซีลีเนียม","78.971","nonmetal",16,4,"นำไฟฟ้าได้ดีขึ้นเมื่อโดนแสง ใช้ในเครื่องถ่ายเอกสารและเซลล์แสงอาทิตย์"],
    [35,"Br","Bromine","โบรมีน","79.904","nonmetal",17,4,"อโลหะชนิดเดียวที่เป็นของเหลวสีน้ำตาลแดงเข้มที่อุณหภูมิห้อง"],
    [36,"Kr","Krypton","คริปทอน","83.798","noble",18,4,"ก๊าซเฉื่อยที่ใช้ในแฟลชถ่ายภาพความเร็วสูงและเลเซอร์ผ่าตัดดวงตา"],
    [37,"Rb","Rubidium","รูบิเดียม","85.468","alkali",1,5,"โลหะแอลคาไลที่ไวต่ออากาศมาก ใช้ในนาฬิกาอะตอมความแม่นยำสูง"],
    [38,"Sr","Strontium","สตรอนเชียม","87.62","alkaline",2,5,"ใช้ทำพลุไฟให้เกิดสีแดงสดใส และใช้ในสีเรืองแสงในที่มืด"],
    [39,"Y","Yttrium","อิตเทรียม","88.906","transition",3,5,"ใช้ผลิตหลอดไฟ LED สีขาวและหน้าจอแสดงผล"],
    [40,"Zr","Zirconium","เซอร์โคเนียม","91.224","transition",4,5,"ทนความร้อนและการกัดกร่อนสูง ใช้หุ้มแท่งเชื้อเพลิงในเตาปฏิกรณ์นิวเคลียร์"],
    [41,"Nb","Niobium","ไนโอเบียม","92.906","transition",5,5,"ใช้ทำแม่เหล็กตัวนำยิ่งยวดในเครื่องเร่งอนุภาคและเครื่องสแกน MRI"],
    [42,"Mo","Molybdenum","โมลิบดีนัม","95.95","transition",6,5,"มีจุดหลอมเหลวสูงมาก ใช้ทำชิ้นส่วนเครื่องยนต์ไอพ่นและขีปนาวุธ"],
    [43,"Tc","Technetium","เทคนีเชียม","98","transition",7,5,"ธาตุสังเคราะห์ชนิดแรกที่มนุษย์สร้างขึ้น ใช้ในทางการแพทย์เพื่อสแกนวินิจฉัยโรค"],
    [44,"Ru","Ruthenium","รูทีเนียม","101.07","transition",8,5,"โลหะหายากตระกูลแพลทินัม ใช้เคลือบหน้าสัมผัสทางไฟฟ้าให้ทนทาน"],
    [45,"Rh","Rhodium","โรเดียม","102.91","transition",9,5,"โลหะมีค่าที่แพงที่สุดชนิดหนึ่ง สะท้อนแสงได้ดี ใช้ชุบเครื่องประดับทองคำขาว"],
    [46,"Pd","Palladium","แพลเลเดียม","106.42","transition",10,5,"ดูดซับก๊าซไฮโดรเจนได้เหมือนฟองน้ำ ใช้ในเครื่องฟอกไอเสียรถยนต์"],
    [47,"Ag","Silver","เงิน","107.87","transition",11,5,"ธาตุที่นำไฟฟ้าและความร้อนได้ดีที่สุดในบรรดาโลหะทั้งหมด"],
    [48,"Cd","Cadmium","แคดเมียม","112.41","transition",12,5,"โลหะหนักที่เป็นพิษ อดีตเคยใช้ทำแบตเตอรี่ Ni-Cd และเม็ดสีเหลืองสด"],
    [49,"In","Indium","อินเดียม","114.82","post",13,5,"โลหะนิ่มมาก ใช้ทำสารเคลือบโปร่งใสนำไฟฟ้าบนหน้าจอสัมผัส (Touchscreen) ของแท็บเล็ต"],
    [50,"Sn","Tin","ดีบุก","118.71","post",14,5,"ใช้เคลือบกระป๋องเหล็กป้องกันสนิม และเป็นส่วนผสมของตะกั่วบัดกรีวงจร"],
    [51,"Sb","Antimony","พลวง","121.76","metalloid",15,5,"ใช้ผสมตะกั่วในแบตเตอรี่รถยนต์และใช้ทำสารหน่วงการติดไฟ"],
    [52,"Te","Tellurium","เทลลูเรียม","127.60","metalloid",16,5,"ใช้ทำแผ่นดิสก์บันทึกข้อมูลแบบเขียนซ้ำและแผงโซลาร์เซลล์ประสิทธิภาพสูง"],
    [53,"I","Iodine","ไอโอดีน","126.90","nonmetal",17,5,"ธาตุอาหารจำเป็นต่อต่อมไทรอยด์ ใช้ทำทิงเจอร์ไอโอดีนใส่แผลฆ่าเชื้อ"],
    [54,"Xe","Xenon","ซีนอน","131.29","noble",18,5,"ก๊าซเฉื่อยที่ให้แสงสีฟ้าสว่างจ้า ใช้ในไฟหน้ารถยนต์ซีนอนและเครื่องยนต์ไอออนของยานอวกาศ"],
    [55,"Cs","Cesium","ซีเซียม","132.91","alkali",1,6,"ใช้วัดเวลาในนาฬิกาอะตอมซึ่งเป็นมาตรฐานกำหนดความยาวของ '1 วินาที' ของโลก"],
    [56,"Ba","Barium","แบเรียม","137.33","alkaline",2,6,"ใช้ทำพลุไฟสีเขียว และใช้ในทางการแพทย์สำหรับให้ผู้ป่วยกลืนเพื่อเอกซเรย์ทางเดินอาหาร"],
    [57,"La","Lanthanum","แลนทานัม","138.91","lanthanide",4,9,"ต้นตระกูลแลนทาไนด์ ใช้ทำเลนส์กล้องถ่ายรูปคุณภาพสูงและแบตเตอรี่รถไฮบริด"],
    [58,"Ce","Cerium","ซีเรียม","140.12","lanthanide",5,9,"ใช้ทำหินไฟแช็กที่เกิดประกายไฟเมื่อขูด และใช้ขัดผิวกระจกเลนส์"],
    [59,"Pr","Praseodymium","เพรซีโอดิเมียม","140.91","lanthanide",6,9,"ใช้ทำแว่นตากันแสงจ้าสำหรับช่างเชื่อมโลหะและช่างเป่าแก้ว"],
    [60,"Nd","Neodymium","นีโอดิเมียม","144.24","lanthanide",7,9,"หัวใจสำคัญของ 'แม่เหล็กนีโอดิเมียม' ที่แรงที่สุด ใช้ในหูฟัง ลำโพง และมอเตอร์รถ EV"],
    [61,"Pm","Promethium","โพรมีเทียม","145","lanthanide",8,9,"ธาตุกัมมันตรังสีหายากในกลุ่มแลนทาไนด์ ใช้ทำแบตเตอรี่นิวเคลียร์ขนาดจิ๋ว"],
    [62,"Sm","Samarium","ซาแมเรียม","150.36","lanthanide",9,9,"ใช้ทำแม่เหล็กที่ทนความร้อนสูงมากโดยไม่สูญเสียอำนาจแม่เหล็ก"],
    [63,"Eu","Europium","ยูโรเพียม","151.96","lanthanide",10,9,"สารเรืองแสงสีแดง ใช้ป้องกันการปลอมแปลงในธนบัตรยูโรและหน้าจอทีวี"],
    [64,"Gd","Gadolinium","แกโดลิเนียม","157.25","lanthanide",11,9,"ใช้ฉีดเข้าเส้นเลือดเพื่อช่วยให้ภาพสแกน MRI ชัดเจนขึ้น"],
    [65,"Tb","Terbium","เทอร์เบียม","158.93","lanthanide",12,9,"ให้สารเรืองแสงสีเขียวสดในหลอดประหยัดไฟและหน้าจอแสดงผล"],
    [66,"Dy","Dysprosium","ดิสโพรเซียม","162.50","lanthanide",13,9,"ช่วยเพิ่มความทนทานให้แม่เหล็กในกังหันลมผลิตไฟฟ้าและมอเตอร์รถยนต์ไฟฟ้า"],
    [67,"Ho","Holmium","โฮลเมียม","164.93","lanthanide",14,9,"ธาตุที่มีสมบัติทางแม่เหล็กสูงที่สุด ใช้ในเลเซอร์ผ่าตัดที่แม่นยำ"],
    [68,"Er","Erbium","เออร์เบียม","167.26","lanthanide",15,9,"ใช้ขยายสัญญาณแสงในสายเคเบิลใยแก้วนำแสง (Fiber Optic) สำหรับอินเทอร์เน็ตความเร็วสูง"],
    [69,"Tm","Thulium","ทูเลียม","168.93","lanthanide",16,9,"ใช้เป็นแหล่งกำเนิดรังสีในเครื่องเอกซเรย์แบบพกพา"],
    [70,"Yb","Ytterbium","อิตเทอร์เบียม","173.05","lanthanide",17,9,"ใช้ในนาฬิกาอะตอมรุ่นใหม่และเลเซอร์อุตสาหกรรมกำลังสูง"],
    [71,"Lu","Lutetium","ลูทีเชียม","174.97","lanthanide",18,9,"ธาตุสุดท้ายในกลุ่มแลนทาไนด์ ใช้เป็นตัวเร่งปฏิกิริยาในโรงกลั่นน้ำมัน"],
    [72,"Hf","Hafnium","แฮฟเนียม","178.49","transition",4,6,"ดูดซับนิวตรอนได้ดีเยี่ยม ใช้ทำแท่งควบคุมในเรือดำน้ำพลังงานนิวเคลียร์"],
    [73,"Ta","Tantalum","แทนทาลัม","180.95","transition",5,6,"ทนกรดได้เกือบทุกชนิด ใช้ทำตัวเก็บประจุ (Capacitor) ขนาดจิ๋วในสมาร์ทโฟน"],
    [74,"W","Tungsten","ทังสเตน","183.84","transition",6,6,"โลหะที่มีจุดหลอมเหลวสูงที่สุดในโลก (3,422°C) ใช้ทำไส้หลอดไฟและหัวเจาะ"],
    [75,"Re","Rhenium","รีเนียม","186.21","transition",7,6,"ทนความร้อนสุดขีด ใช้ทำใบพัดกังหันในเครื่องยนต์เครื่องบินไอพ่น"],
    [76,"Os","Osmium","ออสเมียม","190.23","transition",8,6,"ธาตุที่มีความหนาแน่นสูงที่สุดในโลก หนักกว่าตะกั่วเกือบ 2 เท่า"],
    [77,"Ir","Iridium","อิริเดียม","192.22","transition",9,6,"โลหะทนการกัดกร่อนสูง พบมากในชั้นหินยุคไดโนเสาร์สูญพันธุ์ซึ่งมาจากอุกกาบาต"],
    [78,"Pt","Platinum","แพลทินัม","195.08","transition",10,6,"โลหะมีค่าหายาก ทนทานสูง ใช้ทำเครื่องประดับและตัวเร่งปฏิกิริยา"],
    [79,"Au","Gold","ทองคำ","196.97","transition",11,6,"ไม่เป็นสนิม ไม่หมอง นำไฟฟ้าดี ใช้ทำเครื่องประดับและขั้วต่อชิปคอมพิวเตอร์"],
    [80,"Hg","Mercury","ปรอท","200.59","transition",12,6,"โลหะชนิดเดียวที่เป็นของเหลวที่อุณหภูมิห้อง อดีตใช้ในเทอร์โมมิเตอร์วัดไข้"],
    [81,"Tl","Thallium","แทลเลียม","204.38","post",13,6,"โลหะอ่อนสีเทาที่เป็นพิษสูง ใช้ในอุปกรณ์ตรวจจับรังสีอินฟราเรด"],
    [82,"Pb","Lead","ตะกั่ว","207.2","post",14,6,"โลหะหนักเนื้ออ่อน ใช้ทำแบตเตอรี่รถยนต์และแผ่นกำบังรังสีเอกซ์"],
    [83,"Bi","Bismuth","บิสมัท","208.98","post",15,6,"เมื่อตกผลึกจะเกิดชั้นออกไซด์สะท้อนแสงเป็นสีรุ้งสวยงามเหมือนงานศิลปะไซไฟ"],
    [84,"Po","Polonium","พอโลเนียม","209","metalloid",16,6,"ธาตุกัมมันตรังสีหายากที่ค้นพบโดย มารี กูรี ใช้กำจัดไฟฟ้าสถิตในโรงงาน"],
    [85,"At","Astatine","แอสทาทีน","210","metalloid",17,6,"ธาตุที่หายากที่สุดชนิดหนึ่งในธรรมชาติ มีอยู่ในเปลือกโลกทั้งหมดไม่ถึง 1 กรัม"],
    [86,"Rn","Radon","เรดอน","222","noble",18,6,"ก๊าซเฉื่อยกัมมันตรังสี ไม่มีสี ไม่มีกลิ่น ที่ระเหยขึ้นมาจากพื้นดินและหิน"],
    [87,"Fr","Francium","แฟรนเซียม","223","alkali",1,7,"โลหะแอลคาไลที่หายากและไม่เสถียรมาก สลายตัวภายในเวลาเพียงไม่กี่นาที"],
    [88,"Ra","Radium","เรเดียม","226","alkaline",2,7,"ธาตุกัมมันตรังสีที่เรืองแสงสีฟ้าจางๆ ในความมืด ค้นพบโดย มารี และ ปิแอร์ กูรี"],
    [89,"Ac","Actinium","แอกทิเนียม","227","actinide",4,10,"ต้นตระกูลแอกทิไนด์ แผ่รังสีกัมมันตรังสีแรงและเรืองแสงสีฟ้าในที่มืด"],
    [90,"Th","Thorium","ทอเรียม","232.04","actinide",5,10,"ตั้งชื่อตามเทพเจ้าธอร์ ใช้เป็นเชื้อเพลิงทางเลือกในโรงไฟฟ้านิวเคลียร์ยุคใหม่"],
    [91,"Pa","Protactinium","โพรแทกทิเนียม","231.04","actinide",6,10,"ธาตุกัมมันตรังสีหายากและมีพิษสูง ใช้ในงานวิจัยทางวิทยาศาสตร์เท่านั้น"],
    [92,"U","Uranium","ยูเรเนียม","238.03","actinide",7,10,"เชื้อเพลิงหลักในโรงไฟฟ้านิวเคลียร์และเรือดำน้ำพลังงานนิวเคลียร์"],
    [93,"Np","Neptunium","เนปทูเนียม","237","actinide",8,10,"ธาตุหลังยูเรเนียมชนิดแรกที่สังเคราะห์ขึ้น ตั้งชื่อตามดาวเนปจูน"],
    [94,"Pu","Plutonium","พลูโทเนียม","244","actinide",9,10,"ใช้เป็นแหล่งพลังงานความร้อนให้ยานอวกาศที่เดินทางไปไกลจากดวงอาทิตย์ เช่น ยาน Voyager"],
    [95,"Am","Americium","อะเมริเซียม","243","actinide",10,10,"ธาตุสังเคราะห์ที่มีอยู่ในบ้านแทบทุกหลัง เพราะใช้ใน 'เครื่องตรวจจับควันไฟ' (Smoke Detector)"],
    [96,"Cm","Curium","คูเรียม","247","actinide",11,10,"ตั้งชื่อเพื่อเป็นเกียรติแก่ มารี และ ปิแอร์ กูรี ใช้ในเครื่องวิเคราะห์หินบนดาวอังคาร"],
    [97,"Bk","Berkelium","เบอร์คีเลียม","247","actinide",12,10,"สังเคราะห์ขึ้นครั้งแรกที่มหาวิทยาลัยแคลิฟอร์เนีย เบิร์กลีย์"],
    [98,"Cf","Californium","แคลิฟอร์เนียม","251","actinide",13,10,"ปล่อยอนุภาคนิวตรอนออกมาจำนวนมาก ใช้ในการเริ่มต้นเดินเครื่องปฏิกรณ์นิวเคลียร์"],
    [99,"Es","Einsteinium","ไอน์สไตเนียม","252","actinide",14,10,"ตั้งชื่อตาม อัลเบิร์ต ไอน์สไตน์ ค้นพบครั้งแรกในเศษซากจากการทดลองระเบิดไฮโดรเจน"],
    [100,"Fm","Fermium","เฟอร์เมียม","257","actinide",15,10,"ตั้งชื่อตาม เอนริโก แฟร์มี นักฟิสิกส์ผู้สร้างเตาปฏิกรณ์นิวเคลียร์เครื่องแรกของโลก"],
    [101,"Md","Mendelevium","เมนเดลีเวียม","258","actinide",16,10,"ตั้งชื่อตาม ดมิทรี เมนเดเลเยฟ บิดาผู้คิดค้นตารางธาตุ"],
    [102,"No","Nobelium","โนเบเลียม","259","actinide",17,10,"ตั้งชื่อตาม อัลเฟรด โนเบล ผู้ก่อตั้งรางวัลโนเบล"],
    [103,"Lr","Lawrencium","ลอว์เรนเซียม","266","actinide",18,10,"ธาตุสุดท้ายในกลุ่มแอกทิไนด์ ตั้งชื่อตาม เออร์เนสต์ ลอว์เรนซ์ ผู้ประดิษฐ์เครื่องไซโคลตรอน"],
    [104,"Rf","Rutherfordium","รัทเทอร์ฟอร์เดียม","267","transition",4,7,"ธาตุสังเคราะห์กัมมันตรังสี ตั้งชื่อตาม เออร์เนสต์ รัทเทอร์ฟอร์ด บิดาแห่งฟิสิกส์นิวเคลียร์"],
    [105,"Db","Dubnium","ดุบเนียม","268","transition",5,7,"ตั้งชื่อตามเมืองดุบนาในรัสเซีย ซึ่งเป็นศูนย์วิจัยนิวเคลียร์สำคัญ"],
    [106,"Sg","Seaborgium","ซีบอร์เกียม","269","transition",6,7,"ตั้งชื่อตาม เกล็นน์ ซีบอร์ก นักเคมีผู้ค้นพบธาตุใหม่ถึง 10 ชนิด"],
    [107,"Bh","Bohrium","โบห์เรียม","270","transition",7,7,"ตั้งชื่อตาม นีลส์ บอห์ร นักฟิสิกส์ผู้วางรากฐานแบบจำลองอะตอมและกลศาสตร์ควอนตัม"],
    [108,"Hs","Hassium","แฮสเซียม","277","transition",8,7,"สังเคราะห์ขึ้นในห้องปฏิบัติการที่รัฐเฮ็สเซิน ประเทศเยอรมนี"],
    [109,"Mt","Meitnerium","ไมต์เนอเรียม","278","transition",9,7,"ตั้งชื่อตาม ลีเซอ ไมต์เนอร์ นักฟิสิกส์หญิงผู้ร่วมค้นพบปฏิกิริยานิวเคลียร์ฟิชชัน"],
    [110,"Ds","Darmstadtium","ดาร์มสตัดเทียม","281","transition",10,7,"ค้นพบที่เมืองดาร์มสตัดท์ ประเทศเยอรมนี มีอายุสั้นเพียงเสี้ยววินาที"],
    [111,"Rg","Roentgenium","เรินต์เกเนียม","282","transition",11,7,"ตั้งชื่อตาม วิลเฮล์ม เรินต์เกน ผู้ค้นพบรังสีเอกซ์ (X-ray)"],
    [112,"Cn","Copernicium","โคเปอร์นิเซียม","285","transition",12,7,"ตั้งชื่อตาม นิโคเลาส์ โคเปอร์นิคัส นักดาราศาสตร์ผู้เสนอว่าโลกโคจรรอบดวงอาทิตย์"],
    [113,"Nh","Nihonium","นิโฮเนียม","286","post",13,7,"ธาตุแรกที่ค้นพบโดยนักวิทยาศาสตร์ชาวเอเชีย (ญี่ปุ่น) คำว่า 'นิฮง' แปลว่าประเทศญี่ปุ่น"],
    [114,"Fl","Flerovium","ฟลีโรเวียม","289","post",14,7,"ธาตุหนักยิ่งยวดที่สังเคราะห์ขึ้นในห้องปฏิบัติการและสลายตัวเร็วมาก"],
    [115,"Mc","Moscovium","มอสโกเวียม","290","post",15,7,"ตั้งชื่อตามแคว้นมอสโก ประเทศรัสเซีย"],
    [116,"Lv","Livermorium","ลิเวอร์มอเรียม","293","post",16,7,"ตั้งชื่อตามห้องปฏิบัติการแห่งชาติลอว์เรนซ์ ลิเวอร์มอร์ ในสหรัฐอเมริกา"],
    [117,"Ts","Tennessine","เทนเนสซีน","294","post",17,7,"ตั้งชื่อตามรัฐเทนเนสซี สหรัฐอเมริกา ซึ่งเป็นที่ตั้งของห้องปฏิบัติการโอ๊กริดจ์"],
    [118,"Og","Oganesson","โอกาเนสซอน","294","noble",18,7,"ธาตุตัวสุดท้ายในตารางธาตุปัจจุบัน (เลขอะตอม 118) หนักที่สุดและสังเคราะห์ได้ยากที่สุด"]
  ];

  function getValenceInfo(el) {
    const [Z, , , , , , col, row] = el;
    if (Z === 1) return { valenceE: 1, maxBonds: 1, targetOctet: 2, canExpand: false, note: '1 แขน (ครบ 2)' };
    if (Z === 2) return { valenceE: 2, maxBonds: 0, targetOctet: 2, canExpand: false, note: '0 แขน (เฉื่อย)' };

    const canExpand = row >= 3; // คาบที่ 3 ขึ้นไปสามารถขยายออกเตตได้ (เช่น PCl5, SF6, XeF4)
    const mainGroupMap = {
      1:  { valenceE: 1, maxBonds: 1 },
      2:  { valenceE: 2, maxBonds: 2 },
      13: { valenceE: 3, maxBonds: 3 },
      14: { valenceE: 4, maxBonds: 4 },
      15: { valenceE: 5, maxBonds: canExpand ? 5 : 3 },
      16: { valenceE: 6, maxBonds: canExpand ? 6 : 2 },
      17: { valenceE: 7, maxBonds: canExpand ? 7 : 1 },
      18: { valenceE: 8, maxBonds: canExpand ? 6 : 0 }
    };

    if (mainGroupMap[col]) {
      const info = mainGroupMap[col];
      return { ...info, targetOctet: 8, canExpand, note: canExpand && col >= 15 ? `สูงสุด ${info.maxBonds} แขน` : `${info.maxBonds} แขน` };
    }
    return { valenceE: 2, maxBonds: 2, targetOctet: 8, canExpand: true, note: 'หลายค่า (โลหะ)' };
  }

  const elementBySym = {};
  elementsData.forEach(el => {
    const vInfo = getValenceInfo(el);
    elementBySym[el[1]] = {
      Z: el[0], sym: el[1], en: el[2], th: el[3],
      mass: parseFloat(el[4]) || 0, cat: el[5], col: el[6], row: el[7],
      valenceE: vInfo.valenceE,
      maxBonds: vInfo.maxBonds,
      targetOctet: vInfo.targetOctet,
      canExpand: vInfo.canExpand,
      valenceNote: vInfo.note
    };
  });

  const thermoData = {
    1:[-259,-253,53,2.20], 2:[-272,-269,31,0], 3:[180,1342,167,0.98], 4:[1287,2469,112,1.57],
    5:[2076,3927,87,2.04], 6:[3550,4827,67,2.55], 7:[-210,-196,56,3.04], 8:[-218,-183,48,3.44],
    9:[-220,-188,42,3.98], 10:[-249,-246,38,0], 11:[98,883,190,0.93], 12:[650,1091,145,1.31],
    13:[660,2470,118,1.61], 14:[1414,3265,111,1.90], 15:[44,280,98,2.19], 16:[115,445,88,2.58],
    17:[-101,-34,79,3.16], 18:[-189,-186,71,0], 19:[63,759,243,0.82], 20:[842,1484,194,1.00],
    21:[1541,2836,184,1.36], 22:[1668,3287,176,1.54], 23:[1910,3407,171,1.63], 24:[1907,2671,166,1.66],
    25:[1246,2061,161,1.55], 26:[1538,2862,156,1.83], 27:[1495,2927,152,1.88], 28:[1455,2913,149,1.91],
    29:[1085,2562,145,1.90], 30:[419,907,142,1.65], 31:[30,2400,136,1.81], 32:[938,2833,125,2.01],
    33:[817,614,114,2.18], 34:[221,685,103,2.55], 35:[-7,59,94,2.96], 36:[-157,-153,88,3.00],
    37:[39,688,265,0.82], 38:[777,1377,219,0.95], 39:[1526,2930,212,1.22], 40:[1855,4377,206,1.33],
    41:[2477,4744,198,1.60], 42:[2623,4639,190,2.16], 43:[2157,4265,183,1.90], 44:[2334,4150,178,2.20],
    45:[1964,3695,173,2.28], 46:[1555,2963,169,2.20], 47:[962,2162,165,1.93], 48:[321,767,161,1.69],
    49:[157,2072,156,1.78], 50:[232,2602,145,1.96], 51:[631,1587,133,2.05], 52:[450,988,123,2.10],
    53:[114,184,115,2.66], 54:[-112,-108,108,2.60], 55:[28,671,298,0.79], 56:[727,1845,253,0.89],
    72:[2233,4603,208,1.30], 73:[3017,5458,200,1.50], 74:[3422,5930,193,2.36], 75:[3186,5596,188,1.90],
    76:[3033,5012,185,2.20], 77:[2446,4130,180,2.20], 78:[1768,3825,177,2.28], 79:[1064,2970,174,2.54],
    80:[-39,357,171,2.00], 81:[304,1473,156,1.62], 82:[327,1749,154,2.33], 83:[271,1564,143,2.02],
    84:[254,962,135,2.00], 85:[302,337,127,2.20], 86:[-71,-62,120,2.20], 87:[27,677,348,0.70],
    88:[700,1737,283,0.90], 90:[1750,4788,206,1.30], 92:[1132,4131,175,1.38], 94:[639,3228,175,1.28]
  };

  function getProps(Z, cat) {
    if (thermoData[Z]) {
      const [melt, boil, rad, en] = thermoData[Z];
      return { melt, boil, rad, en, known: true };
    }
    if (cat === 'lanthanide') return { melt: 1050, boil: 2800, rad: 225, en: 1.2, known: true };
    if (cat === 'actinide') return { melt: 1100, boil: 3200, rad: 210, en: 1.3, known: true };
    return { melt: null, boil: null, rad: 150, en: 0, known: false };
  }

  const subshellOrder = [
    ['1s',0,2], ['2s',1,2], ['2p',1,6], ['3s',2,2], ['3p',2,6],
    ['4s',3,2], ['3d',2,10], ['4p',3,6], ['5s',4,2], ['4d',3,10],
    ['5p',4,6], ['6s',5,2], ['4f',3,14], ['5d',4,10], ['6p',5,6],
    ['7s',6,2], ['5f',4,14], ['6d',5,10], ['7p',6,6]
  ];
  const superscripts = { '0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹' };
  const toSup = (n) => String(n).split('').map(d => superscripts[d]).join('');
  const subscripts = { '0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉' };
  const toSub = (n) => String(n).split('').map(d => subscripts[d]).join('');

  function getElectronDetails(Z) {
    let shells = [0, 0, 0, 0, 0, 0, 0];
    let spdfList = [];
    let rem = Z;
    for (const [name, sIdx, cap] of subshellOrder) {
      if (rem <= 0) break;
      const fill = Math.min(rem, cap);
      shells[sIdx] += fill;
      spdfList.push(`${name}${toSup(fill)}`);
      rem -= fill;
    }
    const exceptions = {
      24: [2,8,13,1], 29: [2,8,18,1], 41: [2,8,18,12,1], 42: [2,8,18,13,1],
      44: [2,8,18,15,1], 45: [2,8,18,16,1], 46: [2,8,18,18], 47: [2,8,18,18,1],
      78: [2,8,18,32,17,1], 79: [2,8,18,32,18,1]
    };
    return {
      shells: exceptions[Z] || shells.filter(n => n > 0),
      spdf: spdfList.join(' ')
    };
  }

  // ==========================================
  // 3. วาดโมเดลอะตอม (BOHR ATOM CANVAS)
  // ==========================================
  function drawBohrAtom(canvas, Z, shells, color, angle) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);
    const numShells = shells.length;
    const minR = w * 0.11;
    const maxR = (w / 2) - 12;
    const stepR = numShells > 1 ? (maxR - minR) / (numShells - 1) : 0;

    for (let s = 0; s < numShells; s++) {
      const r = numShells === 1 ? w * 0.22 : minR + s * stepR;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.globalAlpha = 1;

      const eCount = shells[s];
      const dir = s % 2 === 0 ? 1 : -1;
      const shellSpeed = (0.016 - s * 0.0014) * dir;

      for (let e = 0; e < eCount; e++) {
        const theta = (e / eCount) * Math.PI * 2 + angle * shellSpeed * 60;
        const ex = cx + Math.cos(theta) * r;
        const ey = cy + Math.sin(theta) * r;

        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }

    const nucR = w * 0.075;
    ctx.beginPath();
    ctx.arc(cx, cy, nucR, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    ctx.fillStyle = getVarColor('--bg-base');
    ctx.font = `bold ${Math.round(w * 0.044)}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Z}+`, cx, cy);
  }

  // ==========================================
  // 4. ตารางธาตุ 118 ตัว (TABLE VIEW LOGIC + หมู่ 1A-8A)
  // ==========================================
  const filterBar = document.getElementById('filterBar');
  const periodicGrid = document.getElementById('periodicGrid');
  const searchInput = document.getElementById('searchInput');
  const tempControls = document.getElementById('tempControls');
  const tempSlider = document.getElementById('tempSlider');
  const tempReadout = document.getElementById('tempReadout');
  const heatmapLegend = document.getElementById('heatmapLegend');

  let currentMode = 'category';
  let currentFilter = 'all';
  let currentGroupFilter = null;
  let currentTemp = 25;
  let savedNotes = JSON.parse(localStorage.getItem('seiko_element_notes') || '{}');

  Object.entries(categories).forEach(([key, info]) => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn' + (key === 'all' ? ' active' : '');
    btn.innerHTML = `<span class="dot" style="background:var(${info.varName})"></span>${info.label}`;
    btn.addEventListener('click', () => {
      playSynthSound('pop', 420);
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = key;
      refreshTableVisuals();
    });
    filterBar.appendChild(btn);
  });

  const groupHeadersData = [
    { col: 1,  a: '1A', iupac: '1',  isMain: true },
    { col: 2,  a: '2A', iupac: '2',  isMain: true },
    { col: 3,  a: '3B', iupac: '3',  isMain: false },
    { col: 4,  a: '4B', iupac: '4',  isMain: false },
    { col: 5,  a: '5B', iupac: '5',  isMain: false },
    { col: 6,  a: '6B', iupac: '6',  isMain: false },
    { col: 7,  a: '7B', iupac: '7',  isMain: false },
    { col: 8,  a: '8B', iupac: '8',  isMain: false },
    { col: 9,  a: '8B', iupac: '9',  isMain: false },
    { col: 10, a: '8B', iupac: '10', isMain: false },
    { col: 11, a: '1B', iupac: '11', isMain: false },
    { col: 12, a: '2B', iupac: '12', isMain: false },
    { col: 13, a: '3A', iupac: '13', isMain: true },
    { col: 14, a: '4A', iupac: '14', isMain: true },
    { col: 15, a: '5A', iupac: '15', isMain: true },
    { col: 16, a: '6A', iupac: '16', isMain: true },
    { col: 17, a: '7A', iupac: '17', isMain: true },
    { col: 18, a: '8A', iupac: '18', isMain: true }
  ];

  const groupHeaderEls = [];
  groupHeadersData.forEach(g => {
    const gh = document.createElement('div');
    gh.className = 'group-header' + (g.isMain ? ' main-group' : '');
    gh.style.gridColumn = g.col;
    gh.style.gridRow = 1;
    gh.title = `แตะเพื่อกรองเฉพาะหมู่ ${g.a} (หมู่ ${g.iupac})`;
    gh.innerHTML = `<span class="g-a">${g.a}</span><span class="g-iupac">${g.iupac}</span>`;

    gh.addEventListener('click', () => {
      playSynthSound('pop', 480);
      if (currentGroupFilter === g.col) {
        currentGroupFilter = null;
        gh.classList.remove('active-group');
      } else {
        groupHeaderEls.forEach(el => el.classList.remove('active-group'));
        currentGroupFilter = g.col;
        gh.classList.add('active-group');
      }
      refreshTableVisuals();
    });

    periodicGrid.appendChild(gh);
    groupHeaderEls.push(gh);
  });

  const addPlaceholder = (col, row, text) => {
    const div = document.createElement('div');
    div.className = 'series-label';
    div.style.gridColumn = col;
    div.style.gridRow = row + 1;
    div.textContent = text;
    periodicGrid.appendChild(div);
  };
  addPlaceholder(3, 6, '57-71');
  addPlaceholder(3, 7, '89-103');

  const cellElements = [];
  elementsData.forEach((el, idx) => {
    const [num, sym, en, , , cat, col, row] = el;
    const varName = categories[cat]?.varName || '--accent';

    const cell = document.createElement('div');
    cell.className = 'el-cell' + (savedNotes[num] ? ' has-note' : '');
    cell.style.gridColumn = col;
    cell.style.gridRow = row + 1;
    cell.style.setProperty('--el-color', `var(${varName})`);
    cell.innerHTML = `
      <span class="note-dot"></span>
      <span class="el-num">${num}</span>
      <span class="el-sym">${sym}</span>
      <span class="el-name">${en}</span>
    `;

    cell.addEventListener('click', () => handleCellClick(idx));
    periodicGrid.appendChild(cell);
    cellElements.push({ cell, el });
  });

  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      playSynthSound('pop', 460);
      document.querySelectorAll('.mode-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentMode = tab.dataset.mode;

      filterBar.style.display = currentMode === 'category' ? 'flex' : 'none';
      tempControls.classList.toggle('visible', currentMode === 'temperature');
      heatmapLegend.classList.toggle('visible', currentMode === 'radius' || currentMode === 'en');

      refreshTableVisuals();
    });
  });

  tempSlider.addEventListener('input', (e) => {
    currentTemp = Number(e.target.value);
    tempReadout.textContent = `${currentTemp} °C (${currentTemp + 273} K)`;
    refreshTableVisuals();
  });

  document.querySelectorAll('.preset-chip[data-t]').forEach(btn => {
    btn.addEventListener('click', () => {
      playSynthSound('pop', 500);
      currentTemp = Number(btn.dataset.t);
      tempSlider.value = currentTemp;
      tempReadout.textContent = `${currentTemp} °C (${currentTemp + 273} K)`;
      refreshTableVisuals();
    });
  });

  function refreshTableVisuals() {
    const q = searchInput.value.trim().toLowerCase();
    cellElements.forEach(({ cell, el }) => {
      const [num, sym, en, th, , cat, col, row] = el;
      const props = getProps(num, cat);
      const subEl = cell.querySelector('.el-name');

      const matchCat = currentMode !== 'category' || currentFilter === 'all' || cat === currentFilter;
      const matchGroup = !currentGroupFilter || (col === currentGroupFilter && row <= 7);
      const matchSearch = !q ||
        String(num) === q ||
        sym.toLowerCase().includes(q) ||
        en.toLowerCase().includes(q) ||
        th.includes(q);
      cell.classList.toggle('dimmed', !(matchCat && matchGroup && matchSearch));

      if (currentMode === 'category') {
        const varName = categories[cat]?.varName || '--accent';
        cell.style.background = 'var(--bg-card)';
        cell.style.setProperty('--el-color', `var(${varName})`);
        subEl.textContent = en;
      } else if (currentMode === 'temperature') {
        if (!props.known) {
          cell.style.background = 'var(--bg-inset)';
          subEl.textContent = 'N/A';
        } else if (currentTemp < props.melt) {
          cell.style.background = 'var(--bg-card)';
          subEl.textContent = 'SOLID';
        } else if (currentTemp < props.boil) {
          cell.style.background = 'var(--bg-card-hover)';
          subEl.textContent = 'LIQUID';
        } else {
          cell.style.background = 'var(--accent-soft)';
          subEl.textContent = 'GAS';
        }
        cell.style.setProperty('--el-color', 'var(--accent)');
      } else if (currentMode === 'radius') {
        const ratio = Math.min(1, Math.max(0, (props.rad - 30) / 270));
        cell.style.background = `color-mix(in srgb, var(--accent) ${Math.round(ratio * 55)}%, var(--bg-card))`;
        cell.style.setProperty('--el-color', 'var(--accent)');
        subEl.textContent = `${props.rad} pm`;
      } else if (currentMode === 'en') {
        if (props.en === 0) {
          cell.style.background = 'var(--bg-inset)';
          subEl.textContent = '—';
        } else {
          const ratio = Math.min(1, props.en / 4.0);
          cell.style.background = `color-mix(in srgb, var(--accent) ${Math.round(ratio * 60)}%, var(--bg-card))`;
          subEl.textContent = `EN ${props.en.toFixed(2)}`;
        }
        cell.style.setProperty('--el-color', 'var(--accent)');
      }
    });
  }
  searchInput.addEventListener('input', refreshTableVisuals);

  // Compare Mode
  let isCompareMode = false;
  let compareSelection = [];
  let compareAnimId = null;

  const compareModeBtn = document.getElementById('compareModeBtn');
  const compareBanner = document.getElementById('compareBanner');
  const compareStatusText = document.getElementById('compareStatusText');
  const compareBackdrop = document.getElementById('compareBackdrop');
  const compareGridContent = document.getElementById('compareGridContent');

  function setCompareMode(active) {
    isCompareMode = active;
    compareSelection = [];
    compareModeBtn.classList.toggle('active', active);
    compareBanner.classList.toggle('visible', active);
    compareStatusText.textContent = 'โหมดเปรียบเทียบ: แตะเลือกธาตุตัวที่ 1 บนตาราง';
    cellElements.forEach(({ cell }) => cell.classList.remove('selected-compare'));
  }

  compareModeBtn.addEventListener('click', () => {
    playSynthSound('pop', 520);
    setCompareMode(!isCompareMode);
  });

  document.getElementById('cancelCompareBtn').addEventListener('click', () => {
    playSynthSound('pop', 360);
    setCompareMode(false);
  });

  function handleCellClick(idx) {
    if (!isCompareMode) {
      playSynthSound('pop', 560);
      openModalByIndex(idx);
      return;
    }
    playSynthSound('pop', 640);
    if (compareSelection.includes(idx)) return;
    compareSelection.push(idx);
    cellElements[idx].cell.classList.add('selected-compare');

    if (compareSelection.length === 1) {
      compareStatusText.textContent = `เลือก [${elementsData[idx][1]}] แล้ว — แตะเลือกธาตุตัวที่ 2 เพื่อเปรียบเทียบ`;
    } else if (compareSelection.length === 2) {
      openCompareModal(compareSelection[0], compareSelection[1]);
    }
  }

  function openCompareModal(idx1, idx2) {
    const items = [elementsData[idx1], elementsData[idx2]];
    compareGridContent.innerHTML = '';

    const canvasList = [];
    items.forEach((el, i) => {
      const [num, sym, en, th, mass, cat] = el;
      const color = getVarColor(categories[cat]?.varName || '--accent');
      const props = getProps(num, cat);
      const eDet = getElectronDetails(num);
      const vDet = elementBySym[sym];

      const col = document.createElement('div');
      col.className = 'comp-col';
      col.style.borderColor = color;
      col.innerHTML = `
        <div style="font-family:'Courier New',monospace; color:${color}; font-weight:bold;">#${num} // ${sym}</div>
        <h3 style="color:var(--text-primary); margin:2px 0;">${en}</h3>
        <div style="font-size:0.8rem; color:var(--text-secondary); margin-bottom:6px;">${th}</div>
        <canvas id="compCanvas${i}" width="232" height="232"></canvas>
        <div class="comp-stat"><label>มวลอะตอม</label><span>${mass}</span></div>
        <div class="comp-stat"><label>Valence e⁻</label><span>${vDet.valenceE} e⁻ (${vDet.valenceNote})</span></div>
        <div class="comp-stat"><label>จุดหลอมเหลว</label><span>${props.known ? props.melt + ' °C' : 'N/A'}</span></div>
        <div class="comp-stat"><label>จุดเดือด</label><span>${props.known ? props.boil + ' °C' : 'N/A'}</span></div>
        <div class="comp-stat"><label>รัศมีอะตอม</label><span>${props.rad} pm</span></div>
        <div class="comp-stat"><label>ค่า EN</label><span>${props.en || '—'}</span></div>
      `;
      compareGridContent.appendChild(col);
      canvasList.push({ canvas: col.querySelector('canvas'), num, shells: eDet.shells, color });
    });

    compareBackdrop.classList.add('open');

    let angle = 0;
    if (compareAnimId) cancelAnimationFrame(compareAnimId);
    function animCompare() {
      canvasList.forEach(c => drawBohrAtom(c.canvas, c.num, c.shells, c.color, angle));
      angle += 0.016;
      compareAnimId = requestAnimationFrame(animCompare);
    }
    animCompare();
  }

  document.getElementById('closeCompareModal').addEventListener('click', () => {
    playSynthSound('pop', 350);
    compareBackdrop.classList.remove('open');
    if (compareAnimId) cancelAnimationFrame(compareAnimId);
    setCompareMode(false);
  });

  // Single Atom Modal
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCard = document.getElementById('modalCard');
  const atomCanvas = document.getElementById('atomCanvas');
  const atomWrap = document.getElementById('atomWrap');
  const atomHint = document.getElementById('atomHint');
  const noteInput = document.getElementById('elementNoteInput');
  const toggleShellModeBtn = document.getElementById('toggleShellMode');
  const shellsLabel = document.getElementById('shellsLabel');
  const mShellsEl = document.getElementById('mShells');

  let activeIndex = 0;
  let atomAnimId = null;
  let speedMultiplier = 1;
  let showSpdf = false;
  let currentElectronData = { shells: [1], spdf: '1s¹' };

  atomWrap.addEventListener('click', () => {
    playSynthSound('pop', 680);
    speedMultiplier = speedMultiplier === 1 ? 3.5 : (speedMultiplier === 3.5 ? 0 : 1);
    atomHint.textContent = speedMultiplier === 3.5 ? 'SPEED: TURBO' : (speedMultiplier === 0 ? 'PAUSED' : 'TAP TO BOOST');
  });

  toggleShellModeBtn.addEventListener('click', () => {
    playSynthSound('pop', 500);
    showSpdf = !showSpdf;
    updateShellDisplay();
  });

  function updateShellDisplay() {
    if (showSpdf) {
      shellsLabel.textContent = 'การจัดเรียงอิเล็กตรอน (Quantum Subshells)';
      toggleShellModeBtn.textContent = 'สลับเป็น Bohr';
      mShellsEl.textContent = currentElectronData.spdf;
    } else {
      shellsLabel.textContent = 'การจัดเรียงอิเล็กตรอน (Bohr Shells)';
      toggleShellModeBtn.textContent = 'สลับเป็น spdf';
      mShellsEl.textContent = currentElectronData.shells.join(' · ');
    }
  }

  noteInput.addEventListener('input', () => {
    const z = elementsData[activeIndex][0];
    const text = noteInput.value.trim();
    if (text) {
      savedNotes[z] = noteInput.value;
      cellElements[activeIndex].cell.classList.add('has-note');
    } else {
      delete savedNotes[z];
      cellElements[activeIndex].cell.classList.remove('has-note');
    }
    localStorage.setItem('seiko_element_notes', JSON.stringify(savedNotes));
  });

  function openModalByIndex(idx) {
    activeIndex = (idx + elementsData.length) % elementsData.length;
    const el = elementsData[activeIndex];
    const [num, sym, en, th, mass, cat, , , fact] = el;
    const resolvedColor = getVarColor(categories[cat]?.varName || '--accent');
    const props = getProps(num, cat);
    const vDet = elementBySym[sym];

    modalCard.classList.remove('scanning');
    void modalCard.offsetWidth;
    modalCard.classList.add('scanning');

    modalCard.style.setProperty('--modal-color', resolvedColor);
    document.getElementById('mAtomicBadge').textContent = `#${String(num).padStart(2, '0')} // ${sym}`;
    document.getElementById('mEn').textContent = en;
    document.getElementById('mTh').textContent = th;
    document.getElementById('mCat').textContent = categories[cat]?.label || cat;
    document.getElementById('mMass').textContent = mass;
    const mValenceEl = document.getElementById('mValence');
    if (mValenceEl) mValenceEl.textContent = `${vDet.valenceE} e⁻ / ${vDet.valenceNote}`;

    document.getElementById('mMeltBoil').textContent = props.known ? `${props.melt} / ${props.boil}°C` : 'N/A';
    document.getElementById('mRadEn').textContent = `${props.rad} pm / ${props.en || '—'}`;
    document.getElementById('mFact').textContent = fact;

    currentElectronData = getElectronDetails(num);
    updateShellDisplay();

    noteInput.value = savedNotes[num] || '';
    modalBackdrop.classList.add('open');

    let angle = 0;
    if (atomAnimId) cancelAnimationFrame(atomAnimId);
    function animateSingleAtom() {
      const liveColor = getVarColor(categories[cat]?.varName || '--accent');
      drawBohrAtom(atomCanvas, num, currentElectronData.shells, liveColor, angle);
      angle += 0.016 * speedMultiplier;
      atomAnimId = requestAnimationFrame(animateSingleAtom);
    }
    animateSingleAtom();
  }

  document.getElementById('randomBtn').addEventListener('click', () => {
    playSynthSound('pop', 640);
    openModalByIndex(Math.floor(Math.random() * elementsData.length));
  });

  document.getElementById('prevElBtn').addEventListener('click', () => {
    playSynthSound('pop', 460);
    openModalByIndex(activeIndex - 1);
  });

  document.getElementById('nextElBtn').addEventListener('click', () => {
    playSynthSound('pop', 520);
    openModalByIndex(activeIndex + 1);
  });

  function closePopup() {
    playSynthSound('pop', 340);
    modalBackdrop.classList.remove('open');
    if (atomAnimId) cancelAnimationFrame(atomAnimId);
  }

  document.getElementById('closeModal').addEventListener('click', closePopup);
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closePopup();
  });

  // =========================================================================
  // 5. DYNAMIC MOLECULE SANDBOX ENGINE (MERGE ATOMS)
  // =========================================================================
  const MAX_ATOMS_PER_MOLECULE = 10;

  const thaiPrefixes = {
    1: 'โมโน', 2: 'ได', 3: 'ไตร', 4: 'เตตระ', 5: 'เพนตะ',
    6: 'เฮกซะ', 7: 'เฮปตะ', 8: 'ออกตะ', 9: 'โนนะ', 10: 'เดคะ'
  };

  const anionThaiNames = {
    'H': 'ไฮไดรด์', 'B': 'โบไรด์', 'C': 'คาร์ไบด์', 'Si': 'ซิลิไซด์', 'Ge': 'เจอร์มาไนด์',
    'N': 'ไนไตรด์', 'P': 'ฟอสไฟด์', 'As': 'อาร์เซไนด์', 'Sb': 'แอนติโมไนด์',
    'O': 'ออกไซด์', 'S': 'ซัลไฟด์', 'Se': 'ซีลีไนด์', 'Te': 'เทลลูไรด์', 'Po': 'พอโลไนด์',
    'F': 'ฟลูออไรด์', 'Cl': 'คลอไรด์', 'Br': 'โบรไมด์', 'I': 'ไอโอไดด์',
    'At': 'แอสทาไทด์', 'Ts': 'เทนเนสไซด์'
  };

  function toIdeThaiName(sym) {
    if (anionThaiNames[sym]) return anionThaiNames[sym];
    const base = elementBySym[sym]?.th || sym;
    return base.replace(/ียม$/, '') + 'ไอด์';
  }

  function buildIupacThaiName(orderedSyms, counts) {
    if (orderedSyms.length === 1) {
      const sym = orderedSyms[0];
      const count = counts[sym];
      const baseName = elementBySym[sym]?.th || sym;
      if (count === 1) return baseName;
      return `${thaiPrefixes[count] || ''}${baseName}`;
    }

    return orderedSyms.map((sym, idx) => {
      const count = counts[sym];
      const isFirst = idx === 0;
      const isLast = idx === orderedSyms.length - 1;
      const prefix = (isFirst && count === 1) ? '' : (thaiPrefixes[count] || '');
      const elName = isLast ? toIdeThaiName(sym) : (elementBySym[sym]?.th || sym);
      return `${prefix}${elName}`;
    }).join('');
  }

  const knownCompoundsDB = {
    'H2': { name: 'ก๊าซไฮโดรเจน', desc: 'เชื้อเพลิงจรวดพลังงานสะอาด (ไดไฮโดรเจน)' },
    'N2': { name: 'ก๊าซไนโตรเจน', desc: 'ก๊าซหลัก 78% ในอากาศ (ไดไนโตรเจน)' },
    'O2': { name: 'ก๊าซออกซิเจน', desc: 'ก๊าซจำเป็นต่อการหายใจ (ไดออกซิเจน)' },
    'O3': { name: 'โอโซน', desc: 'ชั้นบรรยากาศกรองรังสี UV (ไตรออกซิเจน)' },
    'F2': { name: 'ก๊าซฟลูออรีน', desc: 'ก๊าซที่ว่องไวต่อปฏิกิริยาเคมีสูงสุด (ไดฟลูออรีน)' },
    'Cl2': { name: 'ก๊าซคลอรีน', desc: 'ก๊าซพิษสีเขียวเหลือง ใช้ฆ่าเชื้อในน้ำ (ไดคลอรีน)' },
    'Br2': { name: 'โบรมีนเหลว', desc: 'ของเหลวระเหยง่ายสีน้ำตาลแดง (ไดโบรมีน)' },
    'I2': { name: 'เกล็ดไอโอดีน', desc: 'ผลึกสีม่วงดำระเหิดเป็นไอสีม่วง (ไดไอโอดีน)' },
    'P4': { name: 'ฟอสฟอรัสขาว', desc: 'อัญรูปฟอสฟอรัสที่ลุกติดไฟเองในอากาศ (เตตระฟอสฟอรัส)' },
    'S8': { name: 'กำมะถันผลึก', desc: 'วงแหวนกำมะถัน 8 อะตอมในธรรมชาติ (ออกตะกำมะถัน)' },
    'H2O': { name: 'น้ำ (Water)', desc: 'ไดไฮโดรเจนโมโนออกไซด์ ตัวทำละลายสากลของสิ่งมีชีวิต' },
    'H2O2': { name: 'ไฮโดรเจนเปอร์ออกไซด์', desc: 'ไดไฮโดรเจนไดออกไซด์ น้ำยาล้างแผลและสารฟอกขาว' },
    'CO': { name: 'คาร์บอนมอนอกไซด์', desc: 'คาร์บอนโมโนออกไซด์ ก๊าซพิษจากการเผาไหม้ไม่สมบูรณ์' },
    'CO2': { name: 'คาร์บอนไดออกไซด์', desc: 'ก๊าซเรือนกระจกและวัตถุดิบสังเคราะห์แสงของพืช' },
    'BF3': { name: 'โบรอนไตรฟลูออไรด์', desc: 'ก๊าซไม่มีสี รูปร่างสามเหลี่ยมแบนราบ (120°)' },
    'PCl5': { name: 'ฟอสฟอรัสเพนตะคลอไรด์', desc: 'โมเลกุลขยายออกเตต รูปร่างพีระมิดคู่ฐานสามเหลี่ยม' },
    'NO': { name: 'ไนตริกออกไซด์', desc: 'ไนโตรเจนโมโนออกไซด์ สารสื่อประสาทและขยายหลอดเลือด' },
    'NO2': { name: 'ไนโตรเจนไดออกไซด์', desc: 'ก๊าซพิษสีน้ำตาลแดงจากท่อไอเสียรถยนต์' },
    'N2O': { name: 'ก๊าซหัวเราะ (ไนตรัสออกไซด์)', desc: 'ไดไนโตรเจนโมโนออกไซด์ ใช้เป็นยาสลบในทางการแพทย์' },
    'SO2': { name: 'ซัลเฟอร์ไดออกไซด์', desc: 'ก๊าซจากภูเขาไฟ สาเหตุของฝนกรด' },
    'SO3': { name: 'ซัลเฟอร์ไตรออกไซด์', desc: 'สารตั้งต้นหลักในการผลิตกรดกำมะถัน' },
    'SiO2': { name: 'ซิลิกา (ทราย / ควอตซ์)', desc: 'ซิลิคอนไดออกไซด์ วัตถุดิบหลักในการผลิตแก้วและชิป' },
    'CH4': { name: 'มีเทน (Methane)', desc: 'คาร์บอนเตตระไฮไดรด์ ก๊าซธรรมชาติและก๊าซชีวภาพ' },
    'C2H2': { name: 'อะเซทิลีน (Acetylene)', desc: 'ไดคาร์บอนไดไฮไดรด์ ก๊าซเชื้อเพลิงสำหรับเชื่อมโลหะ' },
    'C2H4': { name: 'เอทิลีน (Ethylene)', desc: 'ไดคาร์บอนเตตระไฮไดรด์ ฮอร์โมนพืชเร่งการสุกของผลไม้' },
    'C2H6': { name: 'อีเทน (Ethane)', desc: 'ไดคาร์บอนเฮกซะไฮไดรด์ วัตถุดิบผลิตพลาสติกโพลีเอทิลีน' },
    'CH4O': { name: 'เมทานอล (แอลกอฮอล์ไม้)', desc: 'CH₃OH ตัวทำละลายและเชื้อเพลิง (เป็นพิษห้ามดื่ม)' },
    'C2H6O': { name: 'เอทานอล (แอลกอฮอล์)', desc: 'C₂H₅OH แอลกอฮอล์ฆ่าเชื้อและเชื้อเพลิงแก๊สโซฮอล์' },
    'CH2O': { name: 'ฟอร์มาลดีไฮด์ (ฟอร์มาลิน)', desc: 'น้ำยาดองศพและสารตั้งต้นเรซิน' },
    'CH2O2': { name: 'กรดฟอร์มิก (กรดมด)', desc: 'HCOOH กรดที่พบในเหล็กไนของมดและผึ้ง' },
    'C2H4O2': { name: 'กรดอะซิติก (น้ำส้มสายชู)', desc: 'CH₃COOH กรดอินทรีย์ให้รสเปรี้ยวในอาหาร' },
    'CHCl3': { name: 'คลอโรฟอร์ม', desc: 'ยาสลบในอดีตและตัวทำละลายในห้องแล็บ' },
    'CCl4': { name: 'คาร์บอนเตตระคลอไรด์', desc: 'น้ำยาดับเพลิงและสารทำความเย็นในอดีต' },
    'HF': { name: 'กรดไฮโดรฟลูออริก', desc: 'ไฮโดรเจนโมโนฟลูออไรด์ กรดกัดแก้วที่มีฤทธิ์กัดกร่อนสูง' },
    'HCl': { name: 'กรดไฮโดรคลอริก (กรดเกลือ)', desc: 'ไฮโดรเจนโมโนคลอไรด์ กรดในน้ำย่อยกระเพาะอาหาร' },
    'HBr': { name: 'กรดไฮโดรโบรมิก', desc: 'ไฮโดรเจนโมโนโบรไมด์ กรดแก่ในเคมีสังเคราะห์' },
    'HI': { name: 'กรดไฮโดรไอโอดิก', desc: 'ไฮโดรเจนโมโนไอโอไดด์ กรดแฮไลด์ที่แรงที่สุด' },
    'H2S': { name: 'ก๊าซไข่เน่า (ไฮโดรเจนซัลไฟด์)', desc: 'ไดไฮโดรเจนโมโนซัลไฟด์ ก๊าซพิษกลิ่นเหม็นฉุน' },
    'NH3': { name: 'แอมโมเนีย', desc: 'ไนโตรเจนไตรไฮไดรด์ สารตั้งต้นผลิตปุ๋ยและน้ำยาเช็ดกระจก' },
    'PH3': { name: 'ฟอสฟีน (Phosphine)', desc: 'ฟอสฟอรัสไตรไฮไดรด์ ก๊าซพิษใช้รมควันกำจัดแมลงในไซโลข้าว' },
    'HNO3': { name: 'กรดไนตริก (กรดดินประสิว)', desc: 'กรดแก่ใช้กัดโลหะ ผลิตปุ๋ย และวัตถุระเบิด' },
    'H2SO4': { name: 'กรดซัลฟิวริก (กรดกำมะถัน)', desc: 'กรดในแบตเตอรี่รถยนต์ ราชาแห่งสารเคมีอุตสาหกรรม' },
    'NaOH': { name: 'โซดาไฟ (โซเดียมไฮดรอกไซด์)', desc: 'เบสแก่ใช้ทำสบู่ กระดาษ และล้างท่ออุดตัน' },
    'NaCl': { name: 'เกลือแกง (โซเดียมคลอไรด์)', desc: 'ผลึกไอออนิกที่จำเป็นต่อร่างกายและปรุงรสอาหาร' },
    'CaCO3': { name: 'หินปูน / หินอ่อน / เปลือกหอย', desc: 'แคลเซียมคาร์บอเนต' },
    'SF6': { name: 'ซัลเฟอร์เฮกซะฟลูออไรด์', desc: 'ก๊าซหนักกว่าอากาศ 5 เท่า รูปร่างทรงแปดหน้า (Octahedral)' }
  };

  function parseFormulaToAtoms(formulaStr) {
    const atoms = [];
    const regex = /([A-Z][a-z]?)(\d*)/g;
    let match;
    while ((match = regex.exec(formulaStr)) !== null) {
      const sym = match[1];
      const count = match[2] ? parseInt(match[2], 10) : 1;
      for (let i = 0; i < count; i++) atoms.push(sym);
    }
    return atoms;
  }

  function getCanonicalAtomKey(atomList) {
    const counts = {};
    atomList.forEach(sym => { counts[sym] = (counts[sym] || 0) + 1; });
    return Object.keys(counts).sort().map(s => `${s}:${counts[s]}`).join('|');
  }

  const canonicalToFormulaMap = {};
  const formulaOrderMap = {};
  Object.keys(knownCompoundsDB).forEach(formulaKey => {
    const atoms = parseFormulaToAtoms(formulaKey);
    canonicalToFormulaMap[getCanonicalAtomKey(atoms)] = formulaKey;
    const order = [];
    atoms.forEach(s => { if (!order.includes(s)) order.push(s); });
    formulaOrderMap[formulaKey] = order;
  });

  function formatChemicalFormula(atomList) {
    const counts = {};
    atomList.forEach(sym => { counts[sym] = (counts[sym] || 0) + 1; });

    const canonicalKey = getCanonicalAtomKey(atomList);
    const matchedDbKey = canonicalToFormulaMap[canonicalKey];

    let ordered = [];
    if (matchedDbKey && formulaOrderMap[matchedDbKey]) {
      ordered = [...formulaOrderMap[matchedDbKey]];
    } else {
      const syms = Object.keys(counts);
      const isPureOrganic = counts['C'] && counts['H'] && syms.every(s => ['C','H','O','N','S','P','F','Cl','Br','I'].includes(s));
      if (isPureOrganic) {
        ordered.push('C', 'H');
        syms.filter(s => s !== 'C' && s !== 'H').sort((a, b) => {
          const enA = getProps(elementBySym[a]?.Z || 1, '').en || 2.0;
          const enB = getProps(elementBySym[b]?.Z || 1, '').en || 2.0;
          return enA - enB;
        }).forEach(s => ordered.push(s));
      } else {
        const catRank = {
          alkali: 1, alkaline: 2, lanthanide: 3, actinide: 3,
          transition: 4, post: 5, metalloid: 6, nonmetal: 7, noble: 8
        };
        ordered = syms.sort((a, b) => {
          const elA = elementBySym[a];
          const elB = elementBySym[b];
          const rA = catRank[elA?.cat] || 7;
          const rB = catRank[elB?.cat] || 7;
          if (rA !== rB) return rA - rB;
          const enA = getProps(elA?.Z || 1, elA?.cat).en || 2.0;
          const enB = getProps(elB?.Z || 1, elB?.cat).en || 2.0;
          if (enA !== enB) return enA - enB;
          return a.localeCompare(b);
        });
      }
    }

    const plainKey = ordered.map(s => s + (counts[s] > 1 ? counts[s] : '')).join('');
    const prettyFormula = ordered.map(s => s + (counts[s] > 1 ? toSub(counts[s]) : '')).join('');
    const iupacThaiName = buildIupacThaiName(ordered, counts);

    let totalMass = 0;
    atomList.forEach(s => { totalMass += (elementBySym[s]?.mass || 0); });

    return { plainKey, prettyFormula, iupacThaiName, totalMass: totalMass.toFixed(2), count: atomList.length };
  }

  let discoveredKnownSet = new Set(JSON.parse(localStorage.getItem('seiko_known_compounds_v49') || '[]'));
  let savedCustomMolecules = JSON.parse(localStorage.getItem('seiko_saved_molecules_v49') || '[]');

  const workspace = document.getElementById('workspace');
  const fxCanvas = document.getElementById('fxCanvas');
  const fxCtx = fxCanvas.getContext('2d');
  let fxWaves = [];

  function resizeFx() {
    if (!workspace || !workspace.clientWidth) return;
    fxCanvas.width = workspace.clientWidth;
    fxCanvas.height = workspace.clientHeight;
  }
  window.addEventListener('resize', resizeFx);

  function spawnShockwave(x, y) {
    fxWaves.push({ x, y, r: 10, maxR: 150, alpha: 0.85, color: getVarColor('--accent') });
  }

  let nodes = [];
  let nextNodeId = 1;
  let draggingNode = null;
  let hoverTargetNode = null;
  let lastTapTime = 0;
  let lastTapNodeId = null;

  function renderFx() {
    if (fxCanvas && fxCanvas.width) {
      fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

      if (draggingNode && hoverTargetNode) {
        fxCtx.beginPath();
        fxCtx.moveTo(draggingNode.x, draggingNode.y);
        fxCtx.lineTo(hoverTargetNode.x, hoverTargetNode.y);
        fxCtx.strokeStyle = getVarColor('--accent');
        fxCtx.lineWidth = 2.5;
        fxCtx.setLineDash([6, 4]);
        fxCtx.stroke();
        fxCtx.setLineDash([]);
      }

      for (let i = fxWaves.length - 1; i >= 0; i--) {
        const w = fxWaves[i];
        w.r += 5.5;
        w.alpha *= 0.91;
        fxCtx.beginPath();
        fxCtx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        fxCtx.strokeStyle = w.color;
        fxCtx.globalAlpha = w.alpha;
        fxCtx.lineWidth = 2.5;
        fxCtx.stroke();
        fxCtx.globalAlpha = 1;
        if (w.r >= w.maxR || w.alpha < 0.02) fxWaves.splice(i, 1);
      }
    }
    requestAnimationFrame(renderFx);
  }
  renderFx();

  const hintOverlay = document.getElementById('hintOverlay');

  function createMoleculeNode(atomList, x, y) {
    if (!atomList || atomList.length === 0) return null;
    if (hintOverlay) hintOverlay.style.display = 'none';

    const info = formatChemicalFormula(atomList);
    const isMolecule = atomList.length > 1;
    const singleEl = !isMolecule ? elementBySym[atomList[0]] : null;
    const known = knownCompoundsDB[info.plainKey];

    const displayName = isMolecule
      ? (known ? known.name : info.iupacThaiName)
      : (singleEl ? singleEl.th : atomList[0]);

    const nodeSize = Math.min(110, 72 + (atomList.length - 1) * 4);

    const el = document.createElement('div');
    el.className = 'sandbox-node' + (isMolecule ? ' molecule' : '');
    el.style.setProperty('--node-size', `${nodeSize}px`);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.innerHTML = `
      ${isMolecule ? `<span class="atom-count-pill">${atomList.length}/${MAX_ATOMS_PER_MOLECULE}</span>` : ''}
      <span class="node-sym">${info.prettyFormula}</span>
      <span class="node-name" title="${displayName}">${displayName}</span>
      <span class="node-mass">${info.totalMass} u</span>
    `;

    const nodeObj = { id: nextNodeId++, atoms: [...atomList], x, y, el };
    nodes.push(nodeObj);
    workspace.appendChild(el);

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);

      const now = Date.now();
      if (lastTapNodeId === nodeObj.id && now - lastTapTime < 300 && nodeObj.atoms.length > 1) {
        splitOneAtom(nodeObj);
        lastTapNodeId = null;
        return;
      }
      lastTapTime = now;
      lastTapNodeId = nodeObj.id;

      playSynthSound('pop');
      draggingNode = nodeObj;
      el.classList.add('dragging');
    });

    el.addEventListener('pointermove', (e) => {
      if (!draggingNode || draggingNode.id !== nodeObj.id) return;
      const rect = workspace.getBoundingClientRect();
      nodeObj.x = Math.max(40, Math.min(rect.width - 40, e.clientX - rect.left));
      nodeObj.y = Math.max(40, Math.min(rect.height - 40, e.clientY - rect.top));
      el.style.left = `${nodeObj.x}px`;
      el.style.top = `${nodeObj.y}px`;

      hoverTargetNode = null;
      nodes.forEach(other => {
        other.el.classList.remove('merge-target');
        if (other.id === nodeObj.id) return;
        const dist = Math.hypot(other.x - nodeObj.x, other.y - nodeObj.y);
        if (dist < 75 && (nodeObj.atoms.length + other.atoms.length) <= MAX_ATOMS_PER_MOLECULE) {
          hoverTargetNode = other;
        }
      });
      if (hoverTargetNode) hoverTargetNode.el.classList.add('merge-target');
    });

    const endDrag = () => {
      if (!draggingNode || draggingNode.id !== nodeObj.id) return;
      el.classList.remove('dragging');

      if (hoverTargetNode) {
        const target = hoverTargetNode;
        target.el.classList.remove('merge-target');

        const combinedAtoms = [...target.atoms, ...nodeObj.atoms];
        if (combinedAtoms.length <= MAX_ATOMS_PER_MOLECULE) {
          const midX = (nodeObj.x + target.x) / 2;
          const midY = (nodeObj.y + target.y) / 2;
          removeNode(nodeObj);
          removeNode(target);

          createMoleculeNode(combinedAtoms, midX, midY);
          playSynthSound('merge');
          spawnShockwave(midX, midY);
          announceMolecule(combinedAtoms);
        } else {
          playSynthSound('error');
        }
      }
      draggingNode = null;
      hoverTargetNode = null;
    };

    el.addEventListener('pointerup', endDrag);
    el.addEventListener('pointercancel', endDrag);
    return nodeObj;
  }

  function removeNode(nodeObj) {
    nodeObj.el.remove();
    nodes = nodes.filter(n => n.id !== nodeObj.id);
  }

  function splitOneAtom(nodeObj) {
    if (nodeObj.atoms.length <= 1) return;
    playSynthSound('split');
    spawnShockwave(nodeObj.x, nodeObj.y);

    const remaining = [...nodeObj.atoms];
    const poppedAtom = remaining.pop();
    const { x, y } = nodeObj;

    removeNode(nodeObj);
    createMoleculeNode(remaining, x - 40, y);
    createMoleculeNode([poppedAtom], x + 46, y);
  }

  const toast = document.getElementById('discoveryToast');
  const toastTitle = document.getElementById('toastTitle');
  const toastDesc = document.getElementById('toastDesc');
  let toastTimer = null;

  function announceMolecule(atomList) {
    const info = formatChemicalFormula(atomList);
    const known = knownCompoundsDB[info.plainKey];

    if (known) {
      const isNew = !discoveredKnownSet.has(info.plainKey);
      if (isNew) {
        discoveredKnownSet.add(info.plainKey);
        localStorage.setItem('seiko_known_compounds_v49', JSON.stringify([...discoveredKnownSet]));
        updateKnownCountUI();
      }
      toast.querySelector('.tag').textContent = isNew ? '★ REAL COMPOUND DISCOVERED!' : 'REAL COMPOUND';
      toastTitle.textContent = `${info.prettyFormula} — ${known.name}`;
      toastDesc.textContent = `${known.desc} (${info.totalMass} g/mol)`;
    } else {
      toast.querySelector('.tag').textContent = `SYNTHESIZED (${info.count}/${MAX_ATOMS_PER_MOLECULE} ATOMS)`;
      toastTitle.textContent = `${info.prettyFormula} — ${info.iupacThaiName}`;
      toastDesc.textContent = `มวลโมเลกุลรวม: ${info.totalMass} g/mol`;
    }

    if (!savedCustomMolecules.some(m => m.plainKey === info.plainKey)) {
      savedCustomMolecules.unshift({
        plainKey: info.plainKey,
        prettyFormula: info.prettyFormula,
        atoms: [...atomList],
        name: known ? known.name : info.iupacThaiName
      });
      if (savedCustomMolecules.length > 35) savedCustomMolecules.pop();
      localStorage.setItem('seiko_saved_molecules_v49', JSON.stringify(savedCustomMolecules));
      document.getElementById('savedTabCount').textContent = savedCustomMolecules.length;
      if (currentTrayTab === 'saved') renderTray();
    }

    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2700);
  }

  function updateKnownCountUI() {
    const totalKnown = Object.keys(knownCompoundsDB).length;
    document.getElementById('knownCountLabel').textContent = `${discoveredKnownSet.size}/${totalKnown}`;
    document.getElementById('savedTabCount').textContent = savedCustomMolecules.length;
  }
  updateKnownCountUI();

  // ==========================================
  // 6. แถบคลังธาตุ 118 ตัว
  // ==========================================
  const trayScroll = document.getElementById('trayScroll');
  const traySearchInput = document.getElementById('traySearchInput');
  let currentTrayTab = 'all118';
  const commonSymbols = ['H','C','N','O','F','Na','Mg','Al','Si','P','S','Cl','K','Ca','Ti','Fe','Cu','Zn','Ag','Au','Hg','Pb','U'];

  function attachTapOnlySpawn(itemEl, spawnCallback) {
    let startX = 0;
    let startY = 0;
    let moved = false;

    itemEl.addEventListener('pointerdown', (e) => {
      startX = e.clientX;
      startY = e.clientY;
      moved = false;
    });

    itemEl.addEventListener('pointermove', (e) => {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
        moved = true;
      }
    });

    itemEl.addEventListener('pointerup', () => {
      if (!moved) spawnCallback();
    });
  }

  document.querySelectorAll('.tray-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      playSynthSound('pop');
      document.querySelectorAll('.tray-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentTrayTab = tab.dataset.tray;
      renderTray();
    });
  });

  traySearchInput.addEventListener('input', renderTray);

  function renderTray() {
    trayScroll.innerHTML = '';
    const q = traySearchInput.value.trim().toLowerCase();

    if (currentTrayTab === 'saved') {
      const filteredSaved = savedCustomMolecules.filter(m =>
        !q || m.plainKey.toLowerCase().includes(q) || m.name.toLowerCase().includes(q)
      );
      if (filteredSaved.length === 0) {
        trayScroll.innerHTML = `<div style="font-size:0.75rem; color:var(--text-muted); padding:18px 8px;">ยังไม่มีสารที่บันทึก ลองลากธาตุมาชนกันบนกระดานดูสิ!</div>`;
        return;
      }
      filteredSaved.forEach(mol => {
        const reFormatted = formatChemicalFormula(mol.atoms);
        const item = document.createElement('div');
        item.className = 'tray-item';
        item.innerHTML = `
          <span class="z-num">${mol.atoms.length}A</span>
          <span class="sym">${reFormatted.prettyFormula}</span>
          <span class="lbl">${mol.name}</span>
        `;
        attachTapOnlySpawn(item, () => {
          playSynthSound('pop');
          const rect = workspace.getBoundingClientRect();
          const spawnX = rect.width * (0.3 + Math.random() * 0.4);
          const spawnY = rect.height * (0.35 + Math.random() * 0.3);
          createMoleculeNode(mol.atoms, spawnX, spawnY);
          spawnShockwave(spawnX, spawnY);
        });
        trayScroll.appendChild(item);
      });
      return;
    }

    const sourceList = currentTrayTab === 'all118'
      ? elementsData
      : elementsData.filter(el => commonSymbols.includes(el[1]));

    const filtered = sourceList.filter(el => {
      const [num, sym, en, th] = el;
      return !q || String(num) === q || sym.toLowerCase().includes(q) || en.toLowerCase().includes(q) || th.includes(q);
    });

    filtered.forEach(el => {
      const [num, sym, , th] = el;
      const item = document.createElement('div');
      item.className = 'tray-item';
      item.innerHTML = `
        <span class="z-num">${num}</span>
        <span class="sym">${sym}</span>
        <span class="lbl">${th}</span>
      `;

      attachTapOnlySpawn(item, () => {
        playSynthSound('pop');
        const rect = workspace.getBoundingClientRect();
        const spawnX = rect.width * (0.28 + Math.random() * 0.44);
        const spawnY = rect.height * (0.32 + Math.random() * 0.36);
        createMoleculeNode([sym], spawnX, spawnY);
        spawnShockwave(spawnX, spawnY);
      });

      trayScroll.appendChild(item);
    });
  }
  renderTray();

  document.getElementById('clearBtn').addEventListener('click', () => {
    playSynthSound('split');
    nodes.forEach(n => n.el.remove());
    nodes = [];
    if (hintOverlay) hintOverlay.style.display = 'block';
  });

  // ==========================================
  // 7. สมุดสารประกอบจริงทั้งหมด
  // ==========================================
  const bookModal = document.getElementById('bookModal');
  const recipeList = document.getElementById('recipeList');
  const compoundSearchInput = document.getElementById('compoundSearchInput');

  function renderCompoundBook() {
    recipeList.innerHTML = '';
    const q = compoundSearchInput.value.trim().toLowerCase();

    const entries = Object.entries(knownCompoundsDB).filter(([plainKey, info]) => {
      if (!q) return true;
      return plainKey.toLowerCase().includes(q) ||
             info.name.toLowerCase().includes(q) ||
             info.desc.toLowerCase().includes(q);
    });

    if (entries.length === 0) {
      recipeList.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding:20px; font-size:0.82rem;">ไม่พบสารประกอบที่ค้นหา</div>`;
      return;
    }

    entries.forEach(([plainKey, info]) => {
      const unlocked = discoveredKnownSet.has(plainKey);
      const prettyKey = plainKey.replace(/\d+/g, m => toSub(m));
      const atomsArr = parseFormulaToAtoms(plainKey);

      const row = document.createElement('div');
      row.className = 'recipe-row' + (unlocked ? ' unlocked' : '');
      row.innerHTML = `
        <div style="flex:1; min-width:0;">
          <strong style="color:${unlocked ? 'var(--accent)' : 'var(--text-primary)'}; font-family:'Courier New',monospace; font-size:0.86rem;">
            ${prettyKey} — ${info.name} ${unlocked ? '★' : ''}
          </strong>
          <div style="font-size:0.72rem; color:var(--text-secondary); margin-top:3px; line-height:1.35;">
            ${info.desc} (${atomsArr.length} อะตอม)
          </div>
        </div>
        <button class="spawn-compound-btn" title="เสกสารนี้ลงโต๊ะทดลอง">+ เสกลงโต๊ะ</button>
      `;

      row.querySelector('.spawn-compound-btn').addEventListener('click', () => {
        playSynthSound('merge');
        bookModal.classList.remove('open');
        const rect = workspace.getBoundingClientRect();
        const spawnX = rect.width * (0.35 + Math.random() * 0.3);
        const spawnY = rect.height * (0.35 + Math.random() * 0.3);
        createMoleculeNode(atomsArr, spawnX, spawnY);
        spawnShockwave(spawnX, spawnY);
        announceMolecule(atomsArr);
      });

      recipeList.appendChild(row);
    });
  }

  compoundSearchInput.addEventListener('input', renderCompoundBook);

  document.getElementById('bookBtn').addEventListener('click', () => {
    playSynthSound('pop');
    compoundSearchInput.value = '';
    renderCompoundBook();
    bookModal.classList.add('open');
  });

  document.getElementById('closeBookBtn').addEventListener('click', () => {
    playSynthSound('pop');
    bookModal.classList.remove('open');
  });
  bookModal.addEventListener('click', (e) => {
    if (e.target === bookModal) bookModal.classList.remove('open');
  });

  // =========================================================================
  // 8. COVALENT BOND & VSEPR MOLECULAR GEOMETRY ENGINE
  // =========================================================================
  const bondWorkspace = document.getElementById('bondWorkspace');
  const bondCanvas = document.getElementById('bondCanvas');
  const bondCtx = bondCanvas ? bondCanvas.getContext('2d') : null;
  const bondStatusPill = document.getElementById('bondStatusPill');
  const bondLinkModeBtn = document.getElementById('bondLinkModeBtn');
  const bondAutoLayoutBtn = document.getElementById('bondAutoLayoutBtn');
  const bondHintOverlay = document.getElementById('bondHintOverlay');
  const bondTrayScroll = document.getElementById('bondTrayScroll');

  const vseprFormulaBadge = document.getElementById('vseprFormulaBadge');
  const vseprShapeName = document.getElementById('vseprShapeName');
  const vseprAnglePill = document.getElementById('vseprAnglePill');

  let bondAtoms = [];
  let covalentBonds = [];
  let nextBondAtomId = 1;
  let nextBondEdgeId = 1;

  let isBondLinkMode = false;
  let selectedBondSource = null;
  let draggingBondAtom = null;
  let lastBondTapId = null;
  let lastBondTapTime = 0;

  // ตารางรูปร่างโมเลกุล VSEPR (AXmEn)
  const vseprShapesDB = {
    '1_0': { th: 'อะตอมคู่ / เส้นตรง', en: 'Linear (Diatomic)', angle: '180°', anglesDeg: [0] },
    '2_0': { th: 'เส้นตรง', en: 'Linear', angle: '180°', anglesDeg: [180, 0] },
    '3_0': { th: 'สามเหลี่ยมแบนราบ', en: 'Trigonal Planar', angle: '120°', anglesDeg: [-90, 30, 150] },
    '2_1': { th: 'มุมงอ (V-shape)', en: 'Bent', angle: '< 120° (~117°)', anglesDeg: [148, 32] },
    '4_0': { th: 'ทรงสี่หน้า', en: 'Tetrahedral', angle: '109.5°', anglesDeg: [-90, 18, 90, 162] },
    '3_1': { th: 'พีระมิดฐานสามเหลี่ยม', en: 'Trigonal Pyramidal', angle: '107°', anglesDeg: [145, 90, 35] },
    '2_2': { th: 'มุมงอ (V-shape)', en: 'Bent', angle: '104.5°', anglesDeg: [142, 38] },
    '5_0': { th: 'พีระมิดคู่ฐานสามเหลี่ยม', en: 'Trigonal Bipyramidal', angle: '90°, 120°', anglesDeg: [-90, 90, 0, 155, -155] },
    '4_1': { th: 'ทรงสี่หน้าบิดเบี้ยว / ม้ากระดก', en: 'Seesaw', angle: '< 90°, < 120°', anglesDeg: [-115, -65, 150, 30] },
    '3_2': { th: 'รูปตัวที', en: 'T-shaped', angle: '< 90°', anglesDeg: [-90, 90, 0] },
    '2_3': { th: 'เส้นตรง', en: 'Linear', angle: '180°', anglesDeg: [-90, 90] },
    '6_0': { th: 'ทรงแปดหน้า', en: 'Octahedral', angle: '90°', anglesDeg: [-90, 90, -25, 25, 155, -155] },
    '5_1': { th: 'พีระมิดฐานสี่เหลี่ยม', en: 'Square Pyramidal', angle: '< 90°', anglesDeg: [-90, -20, 25, 155, -160] },
    '4_2': { th: 'สี่เหลี่ยมแบนราบ', en: 'Square Planar', angle: '90°', anglesDeg: [-35, 35, 145, -145] }
  };

  function resizeBondCanvas() {
    if (!bondWorkspace || !bondCanvas || !bondWorkspace.clientWidth) return;
    bondCanvas.width = bondWorkspace.clientWidth;
    bondCanvas.height = bondWorkspace.clientHeight;
    renderBondCanvas();
  }
  window.addEventListener('resize', resizeBondCanvas);

  if (bondLinkModeBtn) {
    bondLinkModeBtn.addEventListener('click', () => {
      playSynthSound('pop', 540);
      isBondLinkMode = !isBondLinkMode;
      selectedBondSource = null;
      bondLinkModeBtn.classList.toggle('active', isBondLinkMode);
      bondAtoms.forEach(a => a.el.classList.remove('selected-source'));
      updateBondAnalysis();
    });
  }

  function getUsedBondsCount(atomId) {
    let total = 0;
    covalentBonds.forEach(b => {
      if (b.a1 === atomId || b.a2 === atomId) total += b.order;
    });
    return total;
  }

  function getConnectedNeighbors(atomId) {
    const neighbors = [];
    covalentBonds.forEach(b => {
      if (b.a1 === atomId) neighbors.push(b.a2);
      else if (b.a2 === atomId) neighbors.push(b.a1);
    });
    return neighbors;
  }

  // วิเคราะห์อะตอมกลางและรูปร่าง VSEPR
  function analyzeVSEPR() {
    if (bondAtoms.length < 2 || covalentBonds.length === 0) return null;

    // หาอะตอมที่มีจำนวนพันธะมากที่สุดเป็นอะตอมกลาง (หากเท่ากันเลือกตัวที่ไม่ใช่ H และค่า EN ต่ำกว่า)
    let central = null;
    let maxDeg = -1;

    bondAtoms.forEach(a => {
      const deg = getConnectedNeighbors(a.id).length;
      if (deg > maxDeg) {
        maxDeg = deg;
        central = a;
      } else if (deg === maxDeg && deg > 0 && central) {
        if (central.sym === 'H' && a.sym !== 'H') central = a;
        else if (a.sym !== 'H' && central.sym !== 'H') {
          const enA = getProps(elementBySym[a.sym].Z, '').en || 2.5;
          const enC = getProps(elementBySym[central.sym].Z, '').en || 2.5;
          if (enA < enC) central = a;
        }
      }
    });

    if (!central || maxDeg === 0) return null;

    const det = elementBySym[central.sym];
    const neighbors = getConnectedNeighbors(central.id);
    const X = neighbors.length; // จำนวนทิศทางพันธะ (กลุ่มอิเล็กตรอนร่วมพันธะ)
    const usedElectrons = getUsedBondsCount(central.id);
    const remainingElectrons = Math.max(0, det.valenceE - usedElectrons);
    const E = Math.floor(remainingElectrons / 2); // จำนวนอิเล็กตรอนคู่โดดเดี่ยว (Lone Pairs)

    const formulaStr = `A${X > 1 ? 'X' + toSub(X) : 'X'}${E > 0 ? 'E' + (E > 1 ? toSub(E) : '') : ''}`;
    const shapeKey = `${X}_${E}`;
    const shapeInfo = vseprShapesDB[shapeKey];

    return {
      central,
      neighbors,
      X,
      E,
      formulaStr,
      shapeInfo: shapeInfo || {
        th: `โครงสร้างผสม (${X} แขน, ${E} คู่โดดเดี่ยว)`,
        en: 'Complex Geometry',
        angle: '—',
        anglesDeg: Array.from({ length: X }, (_, i) => (i / X) * 360 - 90)
      }
    };
  }

  // จัดเรียงตำแหน่งอะตอมตามมุม VSEPR อัตโนมัติ
  function applyAutoVSEPRLayout() {
    const vsepr = analyzeVSEPR();
    if (!vsepr || !bondWorkspace) {
      playSynthSound('error');
      return;
    }
    playSynthSound('merge');
    const w = bondWorkspace.clientWidth || 360;
    const h = bondWorkspace.clientHeight || 340;
    const cx = w / 2;
    const cy = h / 2;
    const armLen = Math.min(w, h) * 0.28;

    vsepr.central.x = cx;
    vsepr.central.y = cy;
    vsepr.central.el.style.left = `${cx}px`;
    vsepr.central.el.style.top = `${cy}px`;

    const degList = vsepr.shapeInfo.anglesDeg;
    vsepr.neighbors.forEach((nId, idx) => {
      const nAtom = bondAtoms.find(a => a.id === nId);
      if (!nAtom) return;
      const deg = degList[idx % degList.length];
      const rad = (deg * Math.PI) / 180;
      nAtom.x = cx + Math.cos(rad) * armLen;
      nAtom.y = cy + Math.sin(rad) * armLen;
      nAtom.el.style.left = `${nAtom.x}px`;
      nAtom.el.style.top = `${nAtom.y}px`;
    });

    renderBondCanvas();
  }

  if (bondAutoLayoutBtn) {
    bondAutoLayoutBtn.addEventListener('click', applyAutoVSEPRLayout);
  }

  function updateBondAtomVisuals(atomObj, centralId = null) {
    const det = elementBySym[atomObj.sym];
    const used = getUsedBondsCount(atomObj.id);
    const currentOctet = det.valenceE + used;

    atomObj.el.querySelector('.b-arms').textContent = `${used}/${det.maxBonds} แขน`;

    atomObj.el.classList.remove('octet-complete', 'octet-over', 'central-atom');
    if (atomObj.id === centralId) {
      atomObj.el.classList.add('central-atom');
    }

    if (used > 0) {
      if (currentOctet === det.targetOctet || (det.canExpand && used <= det.maxBonds && currentOctet >= 8)) {
        atomObj.el.classList.add('octet-complete');
      } else if (currentOctet > det.targetOctet && !det.canExpand) {
        atomObj.el.classList.add('octet-over');
      }
    }

    atomObj.el.querySelectorAll('.lewis-dot').forEach(d => d.remove());
    const freeElectrons = Math.max(0, det.valenceE - used);
    const radius = 29;
    for (let i = 0; i < freeElectrons; i++) {
      const angle = (i / Math.max(freeElectrons, 1)) * Math.PI * 2 - Math.PI / 2;
      const dx = 34 + Math.cos(angle) * radius - 3;
      const dy = 34 + Math.sin(angle) * radius - 3;
      const dot = document.createElement('span');
      dot.className = 'lewis-dot';
      dot.style.left = `${dx}px`;
      dot.style.top = `${dy}px`;
      atomObj.el.appendChild(dot);
    }
  }

  function updateBondAnalysis() {
    const vsepr = analyzeVSEPR();
    const centralId = vsepr ? vsepr.central.id : null;
    bondAtoms.forEach(a => updateBondAtomVisuals(a, centralId));

    // อัปเดตแถบ VSEPR Geometry
    if (vseprFormulaBadge && vseprShapeName && vseprAnglePill) {
      if (vsepr) {
        vseprFormulaBadge.textContent = `สูตร: ${vsepr.formulaStr}`;
        vseprShapeName.innerHTML = `รูปร่าง: <strong>${vsepr.shapeInfo.th}</strong> (${vsepr.shapeInfo.en}) • อะตอมกลาง: ${vsepr.central.sym}`;
        vseprAnglePill.textContent = `มุม: ${vsepr.shapeInfo.angle}`;
      } else {
        vseprFormulaBadge.textContent = `สูตร: —`;
        vseprShapeName.textContent = `รูปร่างโมเลกุล: เชื่อมต่ออย่างน้อย 2 อะตอมเพื่อดูรูปร่าง VSEPR`;
        vseprAnglePill.textContent = `มุม: —`;
      }
    }

    if (!bondStatusPill) return;

    if (isBondLinkMode) {
      if (!selectedBondSource) {
        bondStatusPill.innerHTML = `โหมดเชื่อมพันธะ: <strong>แตะอะตอมที่ 1</strong> เพื่อเริ่มลากแขน`;
      } else {
        bondStatusPill.innerHTML = `เลือก <strong>[${selectedBondSource.sym}]</strong> แล้ว — แตะอะตอมที่ 2 เพื่อเชื่อมพันธะ`;
      }
      return;
    }

    if (bondAtoms.length === 0) {
      bondStatusPill.innerHTML = `วางอะตอมจากแถบด้านล่าง แล้วกด <strong>+ เชื่อมพันธะ</strong> เพื่อสร้างโมเลกุล`;
      return;
    }

    const allSyms = bondAtoms.map(a => a.sym);
    const info = formatChemicalFormula(allSyms);
    const known = knownCompoundsDB[info.plainKey];

    const singleCount = covalentBonds.filter(b => b.order === 1).length;
    const doubleCount = covalentBonds.filter(b => b.order === 2).length;
    const tripleCount = covalentBonds.filter(b => b.order === 3).length;

    const bondSummary = [
      singleCount ? `เดี่ยว ${singleCount}` : '',
      doubleCount ? `คู่ ${doubleCount}` : '',
      tripleCount ? `สาม ${tripleCount}` : ''
    ].filter(Boolean).join(' • ') || 'ยังไม่มีพันธะ';

    const labelName = known ? known.name : info.iupacThaiName;
    bondStatusPill.innerHTML = `<strong>${info.prettyFormula}</strong> (${labelName}) — ${bondSummary}`;
  }

  function toggleOrCreateBond(id1, id2) {
    if (id1 === id2) return;
    const existingIdx = covalentBonds.findIndex(b =>
      (b.a1 === id1 && b.a2 === id2) || (b.a1 === id2 && b.a2 === id1)
    );

    if (existingIdx !== -1) {
      const bond = covalentBonds[existingIdx];
      if (bond.order < 3) {
        bond.order += 1;
        playSynthSound('merge');
      } else {
        covalentBonds.splice(existingIdx, 1);
        playSynthSound('split');
      }
    } else {
      covalentBonds.push({ id: nextBondEdgeId++, a1: id1, a2: id2, order: 1 });
      playSynthSound('merge');
    }
    renderBondCanvas();
    updateBondAnalysis();
  }

  function spawnBondAtom(sym, x, y) {
    if (!bondWorkspace) return null;
    if (bondHintOverlay) bondHintOverlay.style.display = 'none';
    const det = elementBySym[sym];

    const el = document.createElement('div');
    el.className = 'bond-atom-node';
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    el.innerHTML = `
      <span class="b-sym">${sym}</span>
      <span class="b-arms">0/${det.maxBonds} แขน</span>
    `;

    const atomObj = { id: nextBondAtomId++, sym, x, y, el };
    bondAtoms.push(atomObj);
    bondWorkspace.appendChild(el);
    updateBondAtomVisuals(atomObj);
    updateBondAnalysis();

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      el.setPointerCapture(e.pointerId);

      if (isBondLinkMode) {
        if (!selectedBondSource) {
          playSynthSound('pop', 580);
          selectedBondSource = atomObj;
          el.classList.add('selected-source');
          updateBondAnalysis();
        } else if (selectedBondSource.id === atomObj.id) {
          playSynthSound('pop', 360);
          selectedBondSource = null;
          el.classList.remove('selected-source');
          updateBondAnalysis();
        } else {
          const srcId = selectedBondSource.id;
          selectedBondSource.el.classList.remove('selected-source');
          selectedBondSource = null;
          toggleOrCreateBond(srcId, atomObj.id);
        }
        return;
      }

      const now = Date.now();
      if (lastBondTapId === atomObj.id && now - lastBondTapTime < 300) {
        playSynthSound('split');
        covalentBonds = covalentBonds.filter(b => b.a1 !== atomObj.id && b.a2 !== atomObj.id);
        atomObj.el.remove();
        bondAtoms = bondAtoms.filter(a => a.id !== atomObj.id);
        renderBondCanvas();
        updateBondAnalysis();
        lastBondTapId = null;
        return;
      }
      lastBondTapId = atomObj.id;
      lastBondTapTime = now;

      playSynthSound('pop');
      draggingBondAtom = atomObj;
      el.classList.add('dragging-atom');
    });

    el.addEventListener('pointermove', (e) => {
      if (!draggingBondAtom || draggingBondAtom.id !== atomObj.id) return;
      const rect = bondWorkspace.getBoundingClientRect();
      atomObj.x = Math.max(42, Math.min(rect.width - 42, e.clientX - rect.left));
      atomObj.y = Math.max(42, Math.min(rect.height - 42, e.clientY - rect.top));
      el.style.left = `${atomObj.x}px`;
      el.style.top = `${atomObj.y}px`;
      renderBondCanvas();
    });

    const stopDrag = () => {
      if (draggingBondAtom) draggingBondAtom.el.classList.remove('dragging-atom');
      draggingBondAtom = null;
    };
    el.addEventListener('pointerup', stopDrag);
    el.addEventListener('pointercancel', stopDrag);

    return atomObj;
  }

  if (bondCanvas) {
    bondCanvas.addEventListener('pointerdown', (e) => {
      const rect = bondCanvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      for (let i = 0; i < covalentBonds.length; i++) {
        const b = covalentBonds[i];
        const a1 = bondAtoms.find(a => a.id === b.a1);
        const a2 = bondAtoms.find(a => a.id === b.a2);
        if (!a1 || !a2) continue;

        const dist = pointToSegmentDistance(px, py, a1.x, a1.y, a2.x, a2.y);
        if (dist < 18) {
          toggleOrCreateBond(a1.id, a2.id);
          return;
        }
      }
    });
  }

  function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function renderBondCanvas() {
    if (!bondCanvas || !bondCtx || !bondCanvas.width) return;
    bondCtx.clearRect(0, 0, bondCanvas.width, bondCanvas.height);
    const accentColor = getVarColor('--accent');
    const bgColor = getVarColor('--bg-surface');

    // วาดส่วนโค้งแสดงมุมพันธะรอบอะตอมกลางถ้ามี 2 แขนขึ้นไป
    const vsepr = analyzeVSEPR();
    if (vsepr && vsepr.neighbors.length >= 2) {
      bondCtx.save();
      bondCtx.beginPath();
      bondCtx.arc(vsepr.central.x, vsepr.central.y, 48, 0, Math.PI * 2);
      bondCtx.strokeStyle = accentColor;
      bondCtx.globalAlpha = 0.22;
      bondCtx.lineWidth = 1.5;
      bondCtx.setLineDash([4, 4]);
      bondCtx.stroke();
      bondCtx.restore();
    }

    covalentBonds.forEach(b => {
      const a1 = bondAtoms.find(a => a.id === b.a1);
      const a2 = bondAtoms.find(a => a.id === b.a2);
      if (!a1 || !a2) return;

      const dx = a2.x - a1.x;
      const dy = a2.y - a1.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;

      const offsets = b.order === 1 ? [0] : (b.order === 2 ? [-5, 5] : [-8, 0, 8]);

      bondCtx.strokeStyle = accentColor;
      bondCtx.lineWidth = 3;
      bondCtx.lineCap = 'round';

      offsets.forEach(off => {
        bondCtx.beginPath();
        bondCtx.moveTo(a1.x + nx * off, a1.y + ny * off);
        bondCtx.lineTo(a2.x + nx * off, a2.y + ny * off);
        bondCtx.stroke();
      });

      const midX = (a1.x + a2.x) / 2;
      const midY = (a1.y + a2.y) / 2;
      const tag = b.order === 1 ? 'เดี่ยว' : (b.order === 2 ? 'คู่' : 'สาม');

      bondCtx.fillStyle = bgColor;
      bondCtx.strokeStyle = accentColor;
      bondCtx.lineWidth = 1;
      bondCtx.beginPath();
      if (bondCtx.roundRect) {
        bondCtx.roundRect(midX - 17, midY - 9, 34, 18, 5);
      } else {
        bondCtx.rect(midX - 17, midY - 9, 34, 18);
      }
      bondCtx.fill();
      bondCtx.stroke();

      bondCtx.fillStyle = accentColor;
      bondCtx.font = 'bold 9px sans-serif';
      bondCtx.textAlign = 'center';
      bondCtx.textBaseline = 'middle';
      bondCtx.fillText(tag, midX, midY);
    });
  }

  function clearBondBoard() {
    bondAtoms.forEach(a => a.el.remove());
    bondAtoms = [];
    covalentBonds = [];
    selectedBondSource = null;
    renderBondCanvas();
    updateBondAnalysis();
    if (bondHintOverlay) bondHintOverlay.style.display = 'block';
  }

  const bondClearBtn = document.getElementById('bondClearBtn');
  if (bondClearBtn) {
    bondClearBtn.addEventListener('click', () => {
      playSynthSound('split');
      clearBondBoard();
    });
  }

  // โจทย์ตัวอย่างรูปร่างโมเลกุล VSEPR
  document.querySelectorAll('.preset-chip[data-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      playSynthSound('merge');
      clearBondBoard();
      const w = bondWorkspace.clientWidth || 360;
      const h = bondWorkspace.clientHeight || 340;
      const cx = w / 2;
      const cy = h / 2;
      const p = btn.dataset.preset;

      if (p === 'CO2') {
        const c = spawnBondAtom('C', cx, cy);
        const o1 = spawnBondAtom('O', cx - 115, cy);
        const o2 = spawnBondAtom('O', cx + 115, cy);
        covalentBonds.push({ id: nextBondEdgeId++, a1: c.id, a2: o1.id, order: 2 });
        covalentBonds.push({ id: nextBondEdgeId++, a1: c.id, a2: o2.id, order: 2 });
      } else if (p === 'BF3') {
        const b = spawnBondAtom('B', cx, cy);
        const f1 = spawnBondAtom('F', cx, cy - 105);
        const f2 = spawnBondAtom('F', cx + 92, cy + 55);
        const f3 = spawnBondAtom('F', cx - 92, cy + 55);
        [f1, f2, f3].forEach(fAtom => {
          covalentBonds.push({ id: nextBondEdgeId++, a1: b.id, a2: fAtom.id, order: 1 });
        });
      } else if (p === 'CH4') {
        const c = spawnBondAtom('C', cx, cy);
        const h1 = spawnBondAtom('H', cx, cy - 100);
        const h2 = spawnBondAtom('H', cx + 95, cy + 32);
        const h3 = spawnBondAtom('H', cx, cy + 100);
        const h4 = spawnBondAtom('H', cx - 95, cy + 32);
        [h1, h2, h3, h4].forEach(hAtom => {
          covalentBonds.push({ id: nextBondEdgeId++, a1: c.id, a2: hAtom.id, order: 1 });
        });
      } else if (p === 'NH3') {
        const n = spawnBondAtom('N', cx, cy - 22);
        const h1 = spawnBondAtom('H', cx - 88, cy + 52);
        const h2 = spawnBondAtom('H', cx, cy + 78);
        const h3 = spawnBondAtom('H', cx + 88, cy + 52);
        [h1, h2, h3].forEach(hAtom => {
          covalentBonds.push({ id: nextBondEdgeId++, a1: n.id, a2: hAtom.id, order: 1 });
        });
      } else if (p === 'H2O') {
        const o = spawnBondAtom('O', cx, cy - 24);
        const h1 = spawnBondAtom('H', cx - 86, cy + 52);
        const h2 = spawnBondAtom('H', cx + 86, cy + 52);
        covalentBonds.push({ id: nextBondEdgeId++, a1: o.id, a2: h1.id, order: 1 });
        covalentBonds.push({ id: nextBondEdgeId++, a1: o.id, a2: h2.id, order: 1 });
      } else if (p === 'PCl5') {
        const pAtom = spawnBondAtom('P', cx, cy);
        const c1 = spawnBondAtom('Cl', cx, cy - 105);
        const c2 = spawnBondAtom('Cl', cx, cy + 105);
        const c3 = spawnBondAtom('Cl', cx + 105, cy);
        const c4 = spawnBondAtom('Cl', cx - 95, cy + 45);
        const c5 = spawnBondAtom('Cl', cx - 95, cy - 45);
        [c1, c2, c3, c4, c5].forEach(clAtom => {
          covalentBonds.push({ id: nextBondEdgeId++, a1: pAtom.id, a2: clAtom.id, order: 1 });
        });
      } else if (p === 'SF6') {
        const s = spawnBondAtom('S', cx, cy);
        const coords = [
          [cx, cy - 105], [cx, cy + 105],
          [cx + 95, cy - 45], [cx + 95, cy + 45],
          [cx - 95, cy + 45], [cx - 95, cy - 45]
        ];
        coords.forEach(([fx, fy]) => {
          const fAtom = spawnBondAtom('F', fx, fy);
          covalentBonds.push({ id: nextBondEdgeId++, a1: s.id, a2: fAtom.id, order: 1 });
        });
      }
      renderBondCanvas();
      updateBondAnalysis();
    });
  });

  if (bondTrayScroll) {
    const covalentElements = ['H', 'Be', 'B', 'C', 'Si', 'N', 'P', 'As', 'O', 'S', 'Se', 'F', 'Cl', 'Br', 'I', 'Xe'];
    covalentElements.forEach(sym => {
      const det = elementBySym[sym];
      const item = document.createElement('div');
      item.className = 'tray-item';
      item.innerHTML = `
        <span class="z-num">${det.valenceE}e⁻</span>
        <span class="v-badge">${det.maxBonds}แขน</span>
        <span class="sym">${sym}</span>
        <span class="lbl">${det.th}</span>
      `;
      attachTapOnlySpawn(item, () => {
        playSynthSound('pop', 520);
        const rect = bondWorkspace.getBoundingClientRect();
        const spawnX = rect.width * (0.28 + Math.random() * 0.44);
        const spawnY = rect.height * (0.28 + Math.random() * 0.44);
        spawnBondAtom(sym, spawnX, spawnY);
      });
      bondTrayScroll.appendChild(item);
    });
  }

  applyTheme(currentThemeIdx);
});
