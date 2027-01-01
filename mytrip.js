// Jimoto Japan：旅のメモ（mytrip.html）。保存した項目をエリアごと・日ごとに並べ、メモ・地図・書き出し・共有リンク・印刷。docs/TRIP_UGC.md
// 「余白のある計画」のタブ：必ず（予約あり）・行けたら・自由時間に分け、決まっている時間と終電の目安を別に見せる。共有のリンク（#p=）は id と日・時刻だけ。5言語（ja・en・ko・zh-Hant・zh-Hans）。
// scripts/trip_mytrip.py が data/sites/hotel-total/mytrip.js に写す。手で直すのはこのファイル。save.js（JJTrip）を先に読む。
// すべてこの端末の中で動く。共有リンクは、一覧をアドレスの # の後ろに入れるだけ（# の後ろはどのサーバーにも送られない）。
(() => {
  "use strict";
  const R = document.getElementById("mytrip"), J = window.JJTrip;
  if (!R || !J) return;
  const JA = J.JA;
  const TX = {
    ja: { empty: "まだ保存した項目はありません。エリアやテーマのページで「☆ 保存」を押すと、ここに集まります。",
      start: "行き先を探す", unplanned: "日にち未定", day: "{n}日目", add_day: "日を足す", rm_day: "最後の日を外す", note_ph: "メモ（予約番号などは書かないでください。この端末にだけ保存されます）",
      up: "上へ", down: "下へ", del: "外す", move: "日にち", route: "この日の経路を Google マップで",
      clear_q: "保存した項目とメモをすべて消します。よろしいですか？", imp_ok: "{n}件を読み込みました", imp_bad: "読み込めませんでした（Jimoto Japan で書き出したファイルを選んでください）",
      copy: "コピー", copied: "コピーしました", shared_h: "共有された旅のメモ（{n}件）", shared_add: "自分の旅のメモに加える", shared_close: "閉じる",
      shared_ok: "{n}件を加えました", map_h: "地図", map_none: "位置の分かる項目を保存すると、ここに地図が出ます。", count: "{n}件", other: "そのほか",
      kind_h: "見どころ", kind_s: "店", kind_n: "周辺", kind_p: "テーマのスポット", kind_a: "エリア", kind_x: "", stay: "このエリアで宿を探す", stay_cmp: "宿をくらべる",
      ord: "回る順番に並べる", ord_done: "近い順に並べ替えました（直線距離の計算。元に戻すには「上へ・下へ」で動かします）", ord_need: "位置の分かる所が2か所以上あると、回る順番に並べられます。", leg: "次まで{d}・徒歩なら約{m}分（直線×1.3の目安）", leg_far: "次まで{d}（歩くと遠いので、電車・バスが便利）", km: "約{n} km", m: "約{n} m", ord_maps: "順番どおりに地図で開く", ord_leg: "{a}→{b}", ord_total: "合計 {d}", ord_nopos: "位置の分からない所（{n}か所）は最後に置きました",
      off: "通信がなくても開けるようにする", off_ok: "この端末に {n} ページを控えました。電波がない所でも、旅のメモと☆保存したページが開けます（写真と地図の絵は除く。控えはこの端末の中だけ）。", off_up: "控えを新しくする", off_rm: "控えを消す", off_rmok: "控えを消しました", off_no: "このブラウザでは使えません（印刷するか、ファイルに書き出してください）", off_busy: "控えています…", off_on: "通信なしで開ける：{n} ページ" },
    en: { empty: "Nothing saved yet. Tap \u201c\u2606 Save\u201d on an area, a sight or a shop and it will appear here.",
      start: "Find a destination", unplanned: "Not scheduled", day: "Day {n}", add_day: "Add a day", rm_day: "Remove last day", note_ph: "Notes (don't add booking numbers \u2014 saved on this device only)",
      up: "Move up", down: "Move down", del: "Remove", move: "Day", route: "Route for this day in Google Maps",
      clear_q: "Delete all saved items and notes?", imp_ok: "Imported {n} items", imp_bad: "Couldn't read that file (choose a file exported from Jimoto Japan).",
      copy: "Copy", copied: "Copied", shared_h: "A shared trip ({n} items)", shared_add: "Add to my trip", shared_close: "Close",
      shared_ok: "Added {n} items", map_h: "Map", map_none: "Save places with a location and they will appear on this map.", count: "{n} items", other: "Other",
      kind_h: "Sight", kind_s: "Shop", kind_n: "Nearby", kind_p: "Theme spot", kind_a: "Area", kind_x: "", stay: "Find hotels in this area", stay_cmp: "Compare hotels",
      ord: "Put in visiting order", ord_done: "Sorted by distance (straight-line calculation; use Move up / Move down to change it).", ord_need: "Save at least two places with a location to sort them into a route.", leg: "{d} to the next stop · ~{m} min on foot (straight line ×1.3)", leg_far: "{d} to the next stop (far to walk — a train or bus is easier)", km: "~{n} km", m: "~{n} m", ord_maps: "Open the stops in order in a map app", ord_leg: "{a} → {b}", ord_total: "Total {d}", ord_nopos: "{n} places without a location were put last",
      off: "Make it work offline", off_ok: "Saved {n} pages on this device. Your trip notes and ☆-saved pages open without a signal (photos and map tiles excluded; stored only on this device).", off_up: "Update the offline copy", off_rm: "Delete the offline copy", off_rmok: "Offline copy deleted", off_no: "This browser can't do this (print it or export a file instead)", off_busy: "Saving…", off_on: "Available offline: {n} pages" },
  };
  // 韓国語・中国語（繁體・简体）：旅のメモの文言（scripts/trip_mytrip.py の ko・zh-Hant・zh-Hans のページ）
  TX.ko = { empty: "아직 저장한 항목이 없습니다. 지역이나 테마 페이지에서 「☆ 저장」을 누르면 여기에 모입니다.",
    start: "여행지 찾기", unplanned: "날짜 미정", day: "{n}일째", add_day: "하루 추가", rm_day: "마지막 날 빼기", note_ph: "메모 (예약 번호는 적지 마세요. 이 기기에만 저장됩니다)",
    up: "위로", down: "아래로", del: "빼기", move: "날짜", route: "이날의 경로를 Google 지도에서",
    clear_q: "저장한 항목과 메모를 모두 지웁니다. 괜찮습니까?", imp_ok: "{n}건을 불러왔습니다", imp_bad: "불러오지 못했습니다 (Jimoto Japan에서 내보낸 파일을 선택하세요)",
    copy: "복사", copied: "복사했습니다", shared_h: "공유받은 여행 메모 ({n}건)", shared_add: "내 여행 메모에 추가", shared_close: "닫기",
    shared_ok: "{n}건을 추가했습니다", map_h: "지도", map_none: "위치가 있는 항목을 저장하면 여기에 지도가 나옵니다.", count: "{n}건", other: "기타",
    kind_h: "볼거리", kind_s: "가게", kind_n: "주변", kind_p: "테마 장소", kind_a: "지역", kind_x: "", stay: "이 지역에서 숙소 찾기", stay_cmp: "숙소 비교",
    ord: "도는 순서로 정렬", ord_done: "가까운 순으로 정렬했습니다(직선거리 계산. 「위로·아래로」로 바꿀 수 있습니다).", ord_need: "위치가 있는 곳이 2곳 이상이면 도는 순서로 정렬할 수 있습니다.", leg: "다음까지 {d}·걸으면 약 {m}분(직선×1.3 기준)", leg_far: "다음까지 {d}(걷기엔 멀어서 전철·버스가 편리)", km: "약 {n}km", m: "약 {n}m", ord_maps: "순서대로 지도에서 열기", ord_leg: "{a} → {b}", ord_total: "합계 {d}", ord_nopos: "위치를 모르는 곳({n}곳)은 마지막에 두었습니다",
      off: "인터넷 없이도 열 수 있게 하기", off_ok: "이 기기에 {n}페이지를 저장했습니다. 전파가 없는 곳에서도 여행 메모와 ☆ 저장한 페이지를 열 수 있습니다(사진과 지도 그림 제외. 이 기기 안에만 저장).", off_up: "저장본 새로 고치기", off_rm: "저장본 지우기", off_rmok: "저장본을 지웠습니다", off_no: "이 브라우저에서는 쓸 수 없습니다(인쇄하거나 파일로 내보내세요)", off_busy: "저장하는 중…", off_on: "오프라인으로 열 수 있음: {n}페이지" };
  TX["zh-Hant"] = { empty: "還沒有收藏的項目。在地區或主題頁按「☆ 收藏」，就會集中到這裡。",
    start: "尋找目的地", unplanned: "日期未定", day: "第{n}天", add_day: "增加一天", rm_day: "移除最後一天", note_ph: "備註（請勿寫預約編號。只存在這台裝置）",
    up: "往上", down: "往下", del: "移除", move: "日期", route: "用 Google 地圖看這天的路線",
    clear_q: "要刪除所有收藏的項目與備註嗎？", imp_ok: "已讀入 {n} 件", imp_bad: "無法讀入（請選擇從 Jimoto Japan 匯出的檔案）",
    copy: "複製", copied: "已複製", shared_h: "分享給你的旅程（{n} 件）", shared_add: "加入我的旅程", shared_close: "關閉",
    shared_ok: "已加入 {n} 件", map_h: "地圖", map_none: "收藏有位置的項目後，這裡會出現地圖。", count: "{n} 件", other: "其他",
    kind_h: "景點", kind_s: "店家", kind_n: "周邊", kind_p: "主題景點", kind_a: "地區", kind_x: "", stay: "在這個地區找住宿", stay_cmp: "比較住宿",
    ord: "依參觀順序排列", ord_done: "已依距離由近到遠排列（直線距離計算。可用「往上・往下」調整）。", ord_need: "收藏2個以上有位置的地點，就能排出參觀順序。", leg: "到下一站{d}・步行約{m}分（直線×1.3估算）", leg_far: "到下一站{d}（步行較遠，搭電車・巴士較方便）", km: "約{n}公里", m: "約{n}公尺", ord_maps: "依順序在地圖開啟", ord_leg: "{a} → {b}", ord_total: "合計 {d}", ord_nopos: "沒有位置的地點（{n}處）放在最後",
      off: "讓它在沒有網路時也能開啟", off_ok: "已在這台裝置存下 {n} 頁。沒有訊號的地方也能開啟旅程備註與收藏的頁面（不含照片與地圖圖塊。只存在這台裝置）。", off_up: "更新離線副本", off_rm: "刪除離線副本", off_rmok: "已刪除離線副本", off_no: "這個瀏覽器無法使用（請列印或匯出檔案）", off_busy: "儲存中…", off_on: "可離線開啟：{n} 頁" };
  TX["zh-Hans"] = { empty: "还没有收藏的项目。在地区或主题页点「☆ 收藏」，就会集中到这里。",
    start: "寻找目的地", unplanned: "日期未定", day: "第{n}天", add_day: "增加一天", rm_day: "移除最后一天", note_ph: "备注（请勿写预约编号。只保存在这台设备）",
    up: "上移", down: "下移", del: "移除", move: "日期", route: "用 Google 地图看这天的路线",
    clear_q: "要删除所有收藏的项目与备注吗？", imp_ok: "已读入 {n} 件", imp_bad: "无法读入（请选择从 Jimoto Japan 导出的文件）",
    copy: "复制", copied: "已复制", shared_h: "分享给你的行程（{n} 件）", shared_add: "加入我的行程", shared_close: "关闭",
    shared_ok: "已加入 {n} 件", map_h: "地图", map_none: "收藏有位置的项目后，这里会出现地图。", count: "{n} 件", other: "其他",
    kind_h: "景点", kind_s: "店铺", kind_n: "周边", kind_p: "主题景点", kind_a: "地区", kind_x: "", stay: "在这个区域找住宿", stay_cmp: "比较住宿",
    ord: "按游览顺序排列", ord_done: "已按距离由近到远排列（直线距离计算。可用「上移・下移」调整）。", ord_need: "收藏2个以上有位置的地点，就能排出游览顺序。", leg: "到下一站{d}・步行约{m}分钟（直线×1.3估算）", leg_far: "到下一站{d}（步行较远，乘电车・巴士较方便）", km: "约{n}公里", m: "约{n}米", ord_maps: "按顺序在地图打开", ord_leg: "{a} → {b}", ord_total: "合计 {d}", ord_nopos: "没有位置的地点（{n}处）放在最后",
      off: "让它在没有网络时也能打开", off_ok: "已在这台设备存下 {n} 页。没有信号的地方也能打开行程备注与收藏的页面（不含照片与地图图块。只保存在这台设备）。", off_up: "更新离线副本", off_rm: "删除离线副本", off_rmok: "已删除离线副本", off_no: "这个浏览器无法使用（请打印或导出文件）", off_busy: "保存中…", off_on: "可离线打开：{n} 页" };
  // 余白のある計画（必ず・行けたら・自由時間）の文言。圧をかける言い方（「全部回る」「急いで」など）はしない
  const FX = {
    ja: { lead: "予約や時間が決まっている所と、行けたら行く所を分けて、自由な時間も残せます。「行けたら」の所は、その日の気分で選べば十分です。",
      must: "必ず（予約あり）", maybe: "行けたら", time: "予約の時間（あれば）", fixed_h: "決まっている時間", fixed_none: "この日は、時間の決まった予定はありません。", notime: "時間は未定",
      late_h: "帰りの目安（終電・深夜）", late_en: "（英語）", src: "出典", maybe_h: "行けたら", maybe_none: "なし", free_h: "自由時間", free_add: "＋ 自由時間を入れる", free_rm: "外す", free_l: "自由時間",
      len: { "1h": "1時間ほど", "2h": "2時間ほど", half: "半日", open: "長さは決めない" }, unplanned: "日にちが未定の所は「日程」で日を決めると、ここに入ります。",
      print: "この計画を印刷", share: "この計画をリンクで送る", share_p: "リンクには、項目の番号・日にち・「必ず／行けたら」・予約の時間・自由時間の長さだけが入ります。名前やメモは入らず、サーバーにも保存されません。開いた人の画面で、名前を公開のページから読み込みます。",
      shared_h: "送られてきた余白のある計画（{n}件）", loading: "名前を読み込んでいます…", unres: "（名前を読み込めませんでした。通信を確かめてください）", shared_add: "自分の旅のメモに加える", shared_ok: "{n}件を加えました", bad: "このリンクは読み込めませんでした。",
      day_empty: "この日は、まだ何も入れていません。", pr_h: "余白のある計画", pr_note: "「行けたら」は行けなくても大丈夫な所です。時刻は目安です。終電は乗る駅の時刻表で確かめてください。" },
    en: { lead: "Keep what is booked or fixed in time apart from the places you'd like to see if there's time, and leave free time too. The \u201cif there's time\u201d places are simply options for the day.",
      must: "Booked / fixed", maybe: "If there's time", time: "Booking time (if any)", fixed_h: "Fixed times", fixed_none: "Nothing with a fixed time on this day.", notime: "Time not set",
      late_h: "Getting back (last trains, late night)", late_en: "", src: "Source", maybe_h: "If there's time", maybe_none: "None", free_h: "Free time", free_add: "+ Add free time", free_rm: "Remove", free_l: "Free time",
      len: { "1h": "About 1 hour", "2h": "About 2 hours", half: "Half a day", open: "No set length" }, unplanned: "Places without a day appear here once you give them a day under \u201cBy day\u201d.",
      print: "Print this plan", share: "Send this plan as a link", share_p: "The link holds only item IDs, days, booked / if there's time, booking times and free-time lengths \u2014 no names or notes, and nothing is stored on a server. Names are loaded from the public pages on the other person's screen.",
      shared_h: "A plan with free time ({n} items)", loading: "Loading names\u2026", unres: "(Couldn't load the name \u2014 check your connection)", shared_add: "Add to my trip", shared_ok: "Added {n} items", bad: "This link couldn't be read.",
      day_empty: "Nothing on this day yet.", pr_h: "Plan with free time", pr_note: "\u201cIf there's time\u201d places are fine to skip. Times are a guide; check last trains on your station's timetable." },
    ko: { lead: "예약이나 시간이 정해진 곳과, 시간이 되면 가는 곳을 나누고 자유 시간도 남겨 둘 수 있습니다. 「시간 되면」인 곳은 그날 기분에 따라 고르면 충분합니다.",
      must: "꼭 (예약 있음)", maybe: "시간 되면", time: "예약 시간 (있으면)", fixed_h: "정해진 시간", fixed_none: "이날은 시간이 정해진 일정이 없습니다.", notime: "시간 미정",
      late_h: "돌아오는 길 (막차·심야)", late_en: " (영어)", src: "출처", maybe_h: "시간 되면", maybe_none: "없음", free_h: "자유 시간", free_add: "+ 자유 시간 넣기", free_rm: "빼기", free_l: "자유 시간",
      len: { "1h": "1시간 정도", "2h": "2시간 정도", half: "반나절", open: "길이는 정하지 않음" }, unplanned: "날짜가 미정인 곳은 「일정」에서 날짜를 정하면 여기에 들어갑니다.",
      print: "이 계획 인쇄", share: "이 계획을 링크로 보내기", share_p: "링크에는 항목 번호·날짜·「꼭／시간 되면」·예약 시간·자유 시간의 길이만 들어갑니다. 이름이나 메모는 들어가지 않으며 서버에도 저장되지 않습니다. 받은 사람의 화면에서 이름을 공개 페이지에서 불러옵니다.",
      shared_h: "공유받은 여유 있는 계획 ({n}건)", loading: "이름을 불러오는 중…", unres: "(이름을 불러오지 못했습니다. 연결을 확인하세요)", shared_add: "내 여행 메모에 추가", shared_ok: "{n}건을 추가했습니다", bad: "이 링크를 읽을 수 없습니다.",
      day_empty: "이날은 아직 아무것도 넣지 않았습니다.", pr_h: "여유 있는 계획", pr_note: "「시간 되면」인 곳은 못 가도 괜찮은 곳입니다. 시각은 기준입니다. 막차는 타는 역의 시간표에서 확인하세요." },
    "zh-Hant": { lead: "把已預約或時間固定的行程，和有空再去的地方分開，也能留下自由時間。「有空再去」的地方，當天看心情選就好。",
      must: "一定要去（已預約）", maybe: "有空再去", time: "預約時間（若有）", fixed_h: "固定的時間", fixed_none: "這天沒有時間固定的行程。", notime: "時間未定",
      late_h: "回程參考（末班車・深夜）", late_en: "（英文）", src: "出處", maybe_h: "有空再去", maybe_none: "無", free_h: "自由時間", free_add: "＋ 加入自由時間", free_rm: "移除", free_l: "自由時間",
      len: { "1h": "約1小時", "2h": "約2小時", half: "半天", open: "不設長度" }, unplanned: "日期未定的地方，在「日程」決定日期後就會出現在這裡。",
      print: "列印這份計畫", share: "用連結傳送這份計畫", share_p: "連結裡只有項目編號、日期、「一定要去／有空再去」、預約時間與自由時間長度。不含名稱與備註，也不會存在伺服器。開啟的人的畫面會從公開頁面讀入名稱。",
      shared_h: "分享給你的留白行程（{n} 件）", loading: "正在讀入名稱…", unres: "（無法讀入名稱，請確認網路連線）", shared_add: "加入我的旅程", shared_ok: "已加入 {n} 件", bad: "無法讀取這個連結。",
      day_empty: "這天還沒有安排。", pr_h: "留白的行程", pr_note: "「有空再去」的地方，沒去也沒關係。時間僅供參考；末班車請以搭乘車站的時刻表為準。" },
    "zh-Hans": { lead: "把已预约或时间固定的行程，和有空再去的地方分开，也能留下自由时间。「有空再去」的地方，当天看心情选就好。",
      must: "一定要去（已预约）", maybe: "有空再去", time: "预约时间（如有）", fixed_h: "固定的时间", fixed_none: "这天没有时间固定的行程。", notime: "时间未定",
      late_h: "回程参考（末班车・深夜）", late_en: "（英文）", src: "出处", maybe_h: "有空再去", maybe_none: "无", free_h: "自由时间", free_add: "＋ 加入自由时间", free_rm: "移除", free_l: "自由时间",
      len: { "1h": "约1小时", "2h": "约2小时", half: "半天", open: "不设长度" }, unplanned: "日期未定的地方，在「日程」决定日期后就会出现在这里。",
      print: "打印这份计划", share: "用链接发送这份计划", share_p: "链接里只有项目编号、日期、「一定要去／有空再去」、预约时间与自由时间长度。不含名称与备注，也不会保存在服务器。打开的人的界面会从公开页面读入名称。",
      shared_h: "分享给你的留白行程（{n} 件）", loading: "正在读入名称…", unres: "（无法读入名称，请检查网络连接）", shared_add: "加入我的行程", shared_ok: "已加入 {n} 件", bad: "无法读取这个链接。",
      day_empty: "这天还没有安排。", pr_h: "留白的行程", pr_note: "「有空再去」的地方，没去也没关系。时间仅供参考；末班车请以乘车车站的时刻表为准。" },
  };
  const HL = document.documentElement.lang;
  const LG = TX[HL] ? HL : (JA ? "ja" : "en");
  const T = TX[LG], FT = FX[LG];
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DAYC = ["#6b7785", "#d1495b", "#2e86ab", "#3b9c5a", "#e08e0b", "#7a5195", "#00897b", "#c2185b", "#5d4037", "#455a64", "#ef6c00", "#1565c0", "#558b2f", "#6a1b9a", "#ad1457"];
  let st = J.load(), view = (() => { try { return localStorage.getItem("jj_trip_view") || "area"; } catch (e) { return "area"; } })();
  const $ = s => R.querySelector(s);
  const list = $("#mt-list"), mapBox = $("#mt-map");
  const href = x => (J.okPath(x.u) ? J.LROOT + x.u : J.LROOT + "index.html") + (x.t === "p" ? "#sp-" + (x.k.split("_p-")[1] || "") : x.u ? "#sv=" + x.k : "");
  const save = () => { J.store(st); };
  const all = () => Object.values(st.items);
  const dayItems = d => all().filter(x => x.d === d).sort((a, b) => a.o - b.o || a.at - b.at);

  // ---------- 余白のある計画（必ず・行けたら・自由時間）：この端末だけ（localStorage の jj_trip_flex_v1） ----------
  // {c: {項目: "m"（必ず・予約あり）| "y"（行けたら）}, tm: {項目: "HH:MM"（予約の時間）}, fr: [{i: 番号, d: 日, len: 1h|2h|half|open}]}
  // データの形（ほかの機能、例：候補を持ち寄る旅程の下書きが使い回すときもこの形を守る）：
  //   項目の id（k）は save.js の jj_trip_v1 と同じ（<エリア>_h-<id>・<エリア>_s-<id>・<エリア>_n-<id>・<エリア>_a・t-<テーマ>_p-<id>）。日・順は jj_trip_v1 の d・o。
  //   共有のリンク #p= は base64url(JSON {v:1, d: 日数, i: [[k, 日(0=未定), 順, 必ず?1:0, 予約の時刻の分(なし=-1)]], f: [[日, LENS の番号]]})。名前・メモ・位置は入れない。
  // 何も選ばない項目は「行けたら」（予定を詰め込ませない）。数えるのは件数だけ：flex_plan_made/<言語>・flex_plan_shared/<link|print>
  const FK = "jj_trip_flex_v1", LENS = ["1h", "2h", "half", "open"];
  const okTime = v => /^([01]?\d|2[0-3]):[0-5]\d$/.test(String(v || ""));
  const pad = t => { const [h, m] = String(t).split(":"); return String(+h).padStart(2, "0") + ":" + m; };
  const fid = () => Math.random().toString(36).slice(2, 8) || "f";
  function fxLoad() {
    let v = null; try { v = JSON.parse(localStorage.getItem(FK)); } catch (e) {}
    const o = { c: {}, tm: {}, fr: [] };
    if (v && typeof v === "object") {
      for (const [k, c] of Object.entries(v.c || {})) { const kk = J.keyOf(k); if (kk && (c === "m" || c === "y")) o.c[kk] = c; }
      for (const [k, t] of Object.entries(v.tm || {})) { const kk = J.keyOf(k); if (kk && okTime(t)) o.tm[kk] = pad(t); }
      for (const f of (Array.isArray(v.fr) ? v.fr : []).slice(0, 60)) {
        const d = parseInt(f && f.d, 10);
        if (d >= 1 && d <= 14) o.fr.push({ i: String(f.i || "").replace(/[^a-z0-9]/gi, "").slice(0, 12) || fid(), d, len: LENS.includes(f.len) ? f.len : "2h" });
      }
    }
    return o;
  }
  let fx = fxLoad(), fxMade = false;
  const fxSave = () => { try { localStorage.setItem(FK, JSON.stringify(fx)); } catch (e) {} if (!fxMade) { fxMade = true; J.track("flex_plan_made", LG); } };
  const clsOf = x => fx.c[x.k] || "y";
  const byTime = (a, b) => (fx.tm[a.k] || "99") < (fx.tm[b.k] || "99") ? -1 : (fx.tm[a.k] || "99") > (fx.tm[b.k] || "99") ? 1 : a.o - b.o;
  // 終電・深夜の目安（エリアのページの「着いてから困らないために」と同じデータ。scripts/trip_mytrip.py が mytrip_late.json に書く）
  let LATE = null, lateP = null;
  function loadLate() {
    if (lateP) return;
    lateP = fetch(J.ROOT + "mytrip_late.json").then(r => (r.ok ? r.json() : {})).catch(() => ({})).then(d => { LATE = (d && d.a) || {}; if (view === "plan") render(); });
  }
  function lateLines(ys) {
    if (!LATE) return "";
    const seen = new Set(), out = [];
    for (const x of ys) {
      const a = x.a, v = a && LATE[a];
      if (!v || seen.has(a)) continue;
      seen.add(a);
      const own = v[LG], txt = own || v.en || "";
      if (!txt) continue;
      out.push(`<li><b>${esc(x.an || a)}</b>${own || LG === "en" ? "" : `<small>${esc(FT.late_en)}</small>`} <span${own ? "" : ' lang="en"'}>${esc(txt)}</span>`
        + (v.src && v.src[0] ? ` <a class="fx-src" href="${esc(v.src[0])}" target="_blank" rel="noopener nofollow">${esc(FT.src)}</a>` : "") + "</li>");
    }
    return out.length ? `<h4>${esc(FT.late_h)}</h4><ul class="fx-late">${out.join("")}</ul>` : "";
  }
  function prow(x) {
    const c = clsOf(x), t = fx.tm[x.k] || "";
    return `<li class="fx-it${c === "m" ? " fx-m" : ""}" data-k="${esc(x.k)}"><div class="fx-top">` + (c === "m" ? `<b class="fx-t">${esc(t || FT.notime)}</b>` : "")
      + `<span class="fx-nm"><a href="${esc(href(x))}">${esc(x.n)}</a>${x.an ? `<small>${esc(x.an)}</small>` : ""}</span></div>`
      + `<div class="fx-ctl noprint"><span class="fx-seg" role="group" aria-label="${esc(x.n)}">`
      + [["m", FT.must], ["y", FT.maybe]].map(([v, l]) => `<button type="button" class="fx-c${c === v ? " on" : ""}" data-act="fxc" data-c="${v}" aria-pressed="${c === v}">${esc(l)}</button>`).join("") + "</span>"
      + (c === "m" ? `<label class="fx-tm">${esc(FT.time)}<input type="time" data-act="fxt" value="${esc(t)}" step="300"></label>` : "") + `</div></li>`;
  }
  function planHtml() {
    loadLate();
    let h = `<p class="fx-lead noprint">${esc(FT.lead)}</p><div class="fx-cal noprint" id="fx-cal"></div><div class="fx-pr fx-prh"><h2>${esc(FT.pr_h)}</h2><p>${esc(FT.pr_note)}</p></div>`;
    for (let d = 1; d <= st.days; d++) {
      const ys = dayItems(d), must = ys.filter(x => clsOf(x) === "m").sort(byTime), maybe = ys.filter(x => clsOf(x) !== "m"), frs = fx.fr.filter(f => f.d === d);
      h += `<section class="mt-g fx-day" data-day="${d}" style="--dc:${DAYC[d % DAYC.length]}"><h2><i class="mt-dot"></i>${esc(f(T.day, { n: d }))}</h2>`;
      if (!ys.length && !frs.length) h += `<p class="fx-empty">${esc(FT.day_empty)}</p>`;
      if (ys.length) h += `<div class="fx-box fx-fixed"><h3>${esc(FT.fixed_h)}</h3>` + (must.length ? `<ol class="fx-ol">${must.map(prow).join("")}</ol>` : `<p class="fx-none">${esc(FT.fixed_none)}</p>`) + lateLines(ys) + "</div>";
      if (ys.length) h += `<div class="fx-box fx-maybe"><h3>${esc(FT.maybe_h)}</h3>` + (maybe.length ? `<ul class="fx-ol">${maybe.map(prow).join("")}</ul>` : `<p class="fx-none">${esc(FT.maybe_none)}</p>`) + "</div>";
      h += `<div class="fx-box fx-free"><h3>${esc(FT.free_h)}</h3>` + (frs.length ? `<ul class="fx-frl">` + frs.map(fr => `<li class="fx-fr" data-i="${esc(fr.i)}"><span class="fx-frn">${esc(FT.free_l)}</span>`
        + `<select data-act="fxlen" class="noprint" aria-label="${esc(FT.free_l)}">${LENS.map(l => `<option value="${l}"${fr.len === l ? " selected" : ""}>${esc(FT.len[l])}</option>`).join("")}</select><span class="fx-pr">${esc(FT.len[fr.len])}</span>`
        + `<button type="button" class="chip ghost noprint" data-act="fxrm">${esc(FT.free_rm)}</button></li>`).join("") + "</ul>" : "")
        + `<button type="button" class="chip noprint" data-act="fxadd" data-day="${d}">${esc(FT.free_add)}</button></div></section>`;
    }
    const un = dayItems(0);
    if (un.length) h += `<section class="mt-g fx-un noprint"><h2>${esc(T.unplanned)} <small>${esc(f(T.count, { n: un.length }))}</small></h2><p class="fine">${esc(FT.unplanned)}</p><ul class="fx-unl">${un.map(x => `<li><a href="${esc(href(x))}">${esc(x.n)}</a></li>`).join("")}</ul></section>`;
    h += `<div class="fx-tools noprint"><button type="button" class="chip" data-act="fxprint">${esc(FT.print)}</button> <button type="button" class="chip" data-act="fxshare">${esc(FT.share)}</button>`
      + `<div class="mt-sharebox fx-sharebox" hidden><p class="fine">${esc(FT.share_p)}</p><div class="mt-shrow"><input type="text" class="fx-shurl" readonly aria-label="URL"><button type="button" class="chip" data-act="fxcopy">${esc(T.copy)}</button></div></div></div>`;
    return h;
  }
  // カレンダーに入れる（cal.js の JJCal）：旅の1日目からの日付で、必ず（時刻あり＝その時刻・なし＝終日）と、日ごとの「行けたら・自由時間」のメモ1件、飛行機
  function calPanel() {
    const C = window.JJCal, el = document.getElementById("fx-cal");
    if (!C || !el) return;
    C.panel(el, { sig: "mytrip", more: C.readyUrl(), empty: C.T().none_plan, file: "jimoto-trip", name: document.title.split("|")[0].trim(), toggles: ["maybe", "notes", "flights"], events: (start, o) => {
      const t = C.T(), evs = [], abs = x => { try { return new URL(href(x), location.href).href; } catch (e) { return ""; } };
      for (let d = 1; d <= st.days; d++) {
        const date = C.addDays(start, d - 1), ys = dayItems(d);
        ys.filter(x => clsOf(x) === "m").forEach(x => evs.push({ id: x.k, title: x.n, date, time: fx.tm[x.k] || "", loc: [x.n, x.an].filter(Boolean).join(", "), ll: x.ll, url: abs(x),
          desc: [t.booked, o.notes && x.m ? x.m : ""].filter(Boolean).join("\n") }));
        const my = ys.filter(x => clsOf(x) !== "m"), frs = fx.fr.filter(r => r.d === d);
        if (o.maybe && (my.length || frs.length)) evs.push({ id: "day" + d + "-maybe", title: f(t.maybe_t, { d: f(t.day, { n: d }), n: my.length + frs.length }), date,
          desc: [t.maybe_d + ":", ...my.map(x => "・" + x.n + (x.an ? "（" + x.an + "）" : "") + (o.notes && x.m ? " — " + x.m : "") + "\n  " + abs(x)), ...frs.map(r => "・" + f(t.free, { l: FT.len[r.len] }))].join("\n") });
      }
      return evs;
    } });
  }
  // 共有のリンク（#p=）：[項目の id, 日, 順, 必ず=1, 予約の時刻（分。なしは -1）] と [日, 自由時間の長さの番号] だけ。名前・メモ・位置は入れない
  const toMin = t => { const [a, b] = t.split(":"); return +a * 60 + +b; };
  const fromMin = n => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  function fxUrl() {
    const rows = all().map(x => [x.k, x.d, x.o, clsOf(x) === "m" ? 1 : 0, fx.tm[x.k] ? toMin(fx.tm[x.k]) : -1]).slice(0, 150);
    return location.href.split("#")[0] + "#p=" + b64e(JSON.stringify({ v: 1, d: st.days, i: rows, f: fx.fr.map(fr => [fr.d, LENS.indexOf(fr.len)]) }));
  }
  function fxUnpack(s) {
    const v = JSON.parse(b64d(s));
    if (!v || v.v !== 1 || !Array.isArray(v.i)) throw new Error("bad");
    const items = v.i.slice(0, 150).map(r => {
      if (!Array.isArray(r)) return null;
      const k = J.keyOf(r[0]), d = parseInt(r[1], 10), tm = parseInt(r[4], 10);
      if (!k || !(d >= 0 && d <= 14)) return null;
      return { k, d, o: Number.isFinite(+r[2]) ? +r[2] : 0, m: r[3] === 1, tm: tm >= 0 && tm < 1440 ? fromMin(tm) : "" };
    }).filter(Boolean);
    const frs = (Array.isArray(v.f) ? v.f : []).slice(0, 60).map(r => Array.isArray(r) && r[0] >= 1 && r[0] <= 14 && LENS[r[1]] ? { i: fid(), d: parseInt(r[0], 10), len: LENS[r[1]] } : null).filter(Boolean);
    if (!items.length && !frs.length) throw new Error("empty");
    return { days: Math.max(1, Math.min(14, parseInt(v.d, 10) || 1)), items, frs };
  }
  // 名前は、開いた人の画面で公開のページから読む（save.js が項目を見つけるのと同じ決まり）
  function pageOf(k) {
    let m = k.match(/^([a-z0-9-]+)_(?:h|s|n)-/) || k.match(/^([a-z0-9-]+)_a$/);
    if (m) return "area/" + m[1] + ".html";
    m = k.match(/^t-([a-z0-9-]+)_p-/);
    return m ? "theme/" + m[1] + ".html" : "";
  }
  function discover(doc, page) {
    const out = {}, main = doc.querySelector("main[data-area-id]"), aid = main ? J.keyOf(main.dataset.areaId) : "";
    const theme = (page.match(/^theme\/([a-z0-9_-]+)\.html$/) || [])[1] || "";
    const llOf = el => { const v = (el && el.dataset.ll || "").split(",").map(Number); return J.okLL(v) ? v : null; };
    const txt = el => J.clean(el && el.textContent, 80), an = J.clean((doc.querySelector("main h1") || {}).textContent, 60);
    const add = (k, x) => { k = J.keyOf(k); if (k && !out[k]) out[k] = { k, u: page, ...x }; };
    if (aid) {
      add(`${aid}_a`, { n: an, ll: llOf(main), t: "a", a: aid, an });
      doc.querySelectorAll("article.hl[data-id]").forEach(el => add(`${aid}_h-${el.dataset.id}`, { n: el.dataset.n || txt(el.querySelector("h3")), ll: llOf(el), t: "h", a: aid, an }));
      doc.querySelectorAll("li.shop[data-id]").forEach(el => el.dataset.id && add(`${aid}_s-${el.dataset.id}`, { n: txt(el.querySelector("b")), ll: llOf(el), t: "s", a: aid, an }));
      doc.querySelectorAll("details.nb[id^='nb-']").forEach(el => add(`${aid}_n-${el.id.slice(3)}`, { n: txt(el.querySelector(".nb-h b")), ll: llOf(el), t: "n", a: J.keyOf(el.dataset.area) || aid, an }));
    }
    if (theme) doc.querySelectorAll("details.th-sp[id^='sp-']").forEach(el => add(`t-${theme}_p-${el.id.slice(3)}`, { n: txt(el.querySelector(".nb-h b")), ll: llOf(el), t: "p", a: J.keyOf(el.dataset.area), an: "" }));
    return out;
  }
  async function resolve(keys) {
    const got = {}, pages = {};
    for (const k of keys) { if (st.items[k]) { got[k] = st.items[k]; continue; } const p = pageOf(k); if (p) (pages[p] = pages[p] || []).push(k); }
    await Promise.all(Object.keys(pages).slice(0, 20).map(p => fetch(J.LROOT + p).then(r => (r.ok ? r.text() : "")).then(html => {
      if (!html) return;
      const found = discover(new DOMParser().parseFromString(html, "text/html"), p);
      for (const k of pages[p]) if (found[k] && found[k].n) got[k] = found[k];
    }).catch(() => {})));
    return got;
  }
  async function flexIn() {
    const m = location.hash.match(/^#p=([A-Za-z0-9_-]+)$/), box = $("#mt-shared");
    if (!m) return false;
    let v; try { v = fxUnpack(m[1]); } catch (e) { box.innerHTML = `<p>${esc(FT.bad)}</p>`; box.hidden = false; return true; }
    box.innerHTML = `<h2>${esc(f(FT.shared_h, { n: v.items.length }))}</h2><p class="fine">${esc(FT.loading)}</p>`; box.hidden = false;
    const got = await resolve(v.items.map(x => x.k));
    const nm = x => got[x.k] ? `<a href="${esc(href(got[x.k]))}">${esc(got[x.k].n)}</a>` : `<span class="fine">${esc(FT.unres)}</span>`;
    let h = `<h2>${esc(f(FT.shared_h, { n: v.items.length }))}</h2>`;
    for (let d = 1; d <= v.days; d++) {
      const ys = v.items.filter(x => x.d === d).sort((a, b) => a.o - b.o), must = ys.filter(x => x.m).sort((a, b) => (a.tm || "99") < (b.tm || "99") ? -1 : 1), maybe = ys.filter(x => !x.m), frs = v.frs.filter(x => x.d === d);
      if (!ys.length && !frs.length) continue;
      h += `<h3>${esc(f(T.day, { n: d }))}</h3><ul class="fx-shl">` + must.map(x => `<li><b>${esc(x.tm || FT.notime)}</b> ${nm(x)} <small>${esc(FT.must)}</small></li>`).join("")
        + maybe.map(x => `<li>${nm(x)} <small>${esc(FT.maybe)}</small></li>`).join("") + frs.map(x => `<li>${esc(FT.free_l)} <small>${esc(FT.len[x.len])}</small></li>`).join("") + "</ul>";
    }
    const un = v.items.filter(x => !x.d);
    if (un.length) h += `<h3>${esc(T.unplanned)}</h3><ul class="fx-shl">` + un.map(x => `<li>${nm(x)}</li>`).join("") + "</ul>";
    const ok = v.items.filter(x => got[x.k]);
    h += `<p class="mt-shact"><button type="button" class="btn" id="fx-shadd"${ok.length || v.frs.length ? "" : " disabled"}>${esc(FT.shared_add)}</button> <button type="button" class="chip ghost" id="fx-shx">${esc(T.shared_close)}</button></p>`;
    box.innerHTML = h;
    const close = () => { box.hidden = true; history.replaceState(null, "", location.pathname + location.search); };
    box.querySelector("#fx-shadd").addEventListener("click", () => {
      st = J.load();
      const n = J.merge(st, ok.map(x => ({ ...got[x.k], k: x.k, d: x.d, o: x.o, m: st.items[x.k] ? st.items[x.k].m : "", at: Date.now() })), v.days);
      save();
      fx = fxLoad();
      for (const x of ok) { if (!fx.c[x.k]) fx.c[x.k] = x.m ? "m" : "y"; if (x.tm && !fx.tm[x.k]) fx.tm[x.k] = x.tm; }
      fx.fr = fx.fr.concat(v.frs).slice(0, 60);
      fxSave();
      view = "plan"; try { localStorage.setItem("jj_trip_view", view); } catch (e) {}
      render(); close(); msg.textContent = f(FT.shared_ok, { n });
    });
    box.querySelector("#fx-shx").addEventListener("click", close);
    return true;
  }

  // ---------- 一覧 ----------
  function row(x, n) {
    const opts = [`<option value="0"${x.d === 0 ? " selected" : ""}>${esc(T.unplanned)}</option>`]
      .concat(Array.from({ length: st.days }, (_, i) => `<option value="${i + 1}"${x.d === i + 1 ? " selected" : ""}>${esc(f(T.day, { n: i + 1 }))}</option>`)).join("");
    const kind = T["kind_" + x.t] || "";
    return `<li class="mt-it" draggable="true" data-k="${esc(x.k)}" style="--dc:${DAYC[x.d % DAYC.length]}">`
      + `<div class="mt-top"><span class="mt-n">${n}</span><div class="mt-name"><a href="${esc(href(x))}">${esc(x.n)}</a>`
      + `<small>${esc([kind, view === "day" ? x.an : ""].filter(Boolean).join(" · "))}</small></div>`
      + `<div class="mt-ctl"><select data-act="day" aria-label="${esc(T.move)}">${opts}</select>`
      + (view === "day" ? `<button type="button" class="mt-ib" data-act="up" aria-label="${esc(T.up)}">↑</button><button type="button" class="mt-ib" data-act="down" aria-label="${esc(T.down)}">↓</button>` : "")
      + `<button type="button" class="mt-ib mt-del" data-act="del" aria-label="${esc(T.del)}">×</button></div></div>`
      + `<textarea class="mt-note" data-act="note" rows="${x.m ? 2 : 1}" maxlength="500" placeholder="${esc(T.note_ph)}" aria-label="${esc(T.note_ph)}">${esc(x.m)}</textarea>`
      // 保存した泊まるエリアから宿へ（2027-01-01 利用確認の観察：旅のメモから宿の予約へ進む道が無かった）
      + (x.t === "a" && x.a ? `<p class="mt-stay noprint"><a href="${esc(J.MROOT + "stay.html?d=a:" + x.a + "&step=2")}">${esc(T.stay)} →</a><a href="${esc(J.MROOT + "compare.html?area=" + x.a)}">${esc(T.stay_cmp)} →</a></p>` : "")
      + `<p class="mt-pnote">${esc(x.m)}</p></li>`;
  }
  function routeUrl(xs) {
    const pts = xs.filter(x => x.ll).map(x => x.ll.join(","));
    if (pts.length < 2) return "";
    const u = new URL("https://www.google.com/maps/dir/");
    u.searchParams.set("api", "1"); u.searchParams.set("origin", pts[0]); u.searchParams.set("destination", pts[pts.length - 1]);
    if (pts.length > 2) u.searchParams.set("waypoints", pts.slice(1, -1).slice(0, 8).join("|"));
    return u.toString();
  }
  // ---------- 回る順番（この端末の中だけで計算：近い順 → 2-opt。直線距離。外のサービスに送らない） ----------
  const hav = (a, b) => { const R0 = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
    const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 2 * R0 * Math.asin(Math.sqrt(h)); };
  function orderRoute(ps) {   // ps：位置のある項目。最初の項目から始める（いまの1番目を出発点に）
    if (ps.length < 3) return ps.slice();
    const left = ps.slice(1), path = [ps[0]];
    while (left.length) { const cur = path[path.length - 1]; let bi = 0;
      for (let i = 1; i < left.length; i++) if (hav(cur.ll, left[i].ll) < hav(cur.ll, left[bi].ll)) bi = i;
      path.push(left.splice(bi, 1)[0]); }
    const d = (i, j) => hav(path[i].ll, path[j].ll);
    for (let improved = true, guard = 0; improved && guard < 50; guard++) { improved = false;   // 2-opt（道の端は固定しない片道の形）
      for (let i = 1; i < path.length - 1; i++) for (let k = i + 1; k < path.length; k++) {
        const before = d(i - 1, i) + (k + 1 < path.length ? d(k, k + 1) : 0), after = d(i - 1, k) + (k + 1 < path.length ? d(i, k + 1) : 0);
        if (after + 1e-6 < before) { path.splice(i, k - i + 1, ...path.slice(i, k + 1).reverse()); improved = true; } } }
    return path;
  }
  const distTxt = m => m >= 1000 ? f(T.km, { n: (m / 1000).toFixed(m >= 10000 ? 0 : 1) }) : f(T.m, { n: Math.max(50, Math.round(m / 50) * 50) });
  function legsHtml(ys) {
    const ps = ys.filter(x => x.ll); if (ps.length < 2) return "";
    let tot = 0, h = "";
    for (let i = 0; i < ps.length - 1; i++) { const m = hav(ps[i].ll, ps[i + 1].ll); tot += m;
      const w = Math.round(m * 1.3 / 80);
      h += `<li>${esc(f(T.ord_leg, { a: ps[i].n, b: ps[i + 1].n }))}<small>${esc(m * 1.3 <= 2500 ? f(T.leg, { d: distTxt(m), m: Math.max(1, w) }) : f(T.leg_far, { d: distTxt(m) }))}</small></li>`; }
    return `<details class="mt-legs"><summary>${esc(f(T.ord_total, { d: distTxt(tot) }))}</summary><ol>${h}</ol></details>`;
  }
  // 地図のリンク：Google は経由地つき1本、Apple は区間ごと、简体は高德（座標の目印）、韓国語は NAVER（名前で検索）を1か所ずつ（audience_services.json と同じ形）
  function mapLinks(ys) {
    const ps = ys.filter(x => x.ll); if (ps.length < 2) return "";
    const g = routeUrl(ys), out = [];
    if (g) out.push(`<a class="mini" href="${esc(g)}" target="_blank" rel="noopener" data-goatcounter-click="/hotel-total/out/gmaps-mytrip">Google</a>`);
    const ap = []; for (let i = 0; i < ps.length - 1 && i < 9; i++) ap.push(`<a class="mini" href="${esc(`https://maps.apple.com/?saddr=${ps[i].ll.join(",")}&daddr=${ps[i + 1].ll.join(",")}&dirflg=w`)}" target="_blank" rel="noopener" data-goatcounter-click="/hotel-total/out/apple-maps">Apple ${i + 1}→${i + 2}</a>`);
    out.push(...ap);
    if (LG === "zh-Hans") ps.slice(0, 10).forEach((x, i) => out.push(`<a class="mini" href="${esc(`https://uri.amap.com/marker?position=${x.ll[1]},${x.ll[0]}&name=${encodeURIComponent(x.n)}&coordinate=gaode&callnative=1&src=jimotojapan`)}" target="_blank" rel="noopener nofollow" data-goatcounter-click="/hotel-total/out/amap">高德 ${i + 1}</a>`));
    if (LG === "ko") ps.slice(0, 10).forEach((x, i) => out.push(`<a class="mini" href="${esc("https://search.naver.com/search.naver?query=" + encodeURIComponent(x.n))}" target="_blank" rel="noopener nofollow" data-goatcounter-click="/hotel-total/out/naver">NAVER ${i + 1}</a>`));
    return `<div class="mt-maps"><b>${esc(T.ord_maps)}</b>${out.join("")}</div>`;
  }
  function orderDay(d) {
    renumber(d);
    const ys = dayItems(d), ps = ys.filter(x => x.ll), no = ys.filter(x => !x.ll);
    const path = orderRoute(ps).concat(no);
    path.forEach((x, i) => { x.o = i; });
    save(); J.track("route_order", String(ps.length > 9 ? "10+" : ps.length));
    return no.length;
  }
  function render() {
    const xs = all();
    R.classList.toggle("is-empty", !xs.length);
    $("#mt-count").textContent = xs.length ? f(T.count, { n: xs.length }) : "";
    R.querySelectorAll(".mt-tab").forEach(b => b.setAttribute("aria-selected", String(b.dataset.v === view)));
    $(".mt-mapsec").hidden = view === "plan"; $(".mt-tools").hidden = view === "plan" && !!xs.length;
    if (!xs.length) { list.innerHTML = `<div class="mt-empty"><p>${esc(T.empty)}</p><a class="btn" href="${esc(J.LROOT + "cities.html")}">${esc(T.start)} →</a></div>`; drawMap(); return; }
    if (view === "plan") { list.innerHTML = planHtml(); calPanel(); return; }
    let h = xs.some(x => x.d > 0) ? `<div class="fx-cal noprint" id="fx-cal"></div>` : "", n = 0;   // 日にちが決まった所があれば、どの見方でも一番上に「カレンダーに入れる」
    if (view === "area") {
      const groups = {};
      for (const x of xs.sort((a, b) => a.at - b.at)) { const g = x.an || (x.t === "p" ? T.kind_p : T.other); (groups[g] = groups[g] || []).push(x); }
      for (const [g, ys] of Object.entries(groups)) {
        h += `<section class="mt-g"><h2>${esc(g)} <small>${esc(f(T.count, { n: ys.length }))}</small></h2><ol class="mt-ol">` + ys.map(x => row(x, ++n)).join("") + "</ol></section>";
      }
    } else {
      for (let d = 1; d <= st.days; d++) {
        const ys = dayItems(d);
        h += `<section class="mt-g mt-dayg" data-day="${d}" style="--dc:${DAYC[d % DAYC.length]}"><h2><i class="mt-dot"></i>${esc(f(T.day, { n: d }))} <small>${esc(f(T.count, { n: ys.length }))}</small></h2>`
          + `<ol class="mt-ol mt-drop" data-day="${d}">` + ys.map(x => row(x, ++n)).join("") + "</ol>"
          + (ys.filter(x => x.ll).length >= 2 ? `<p class="mt-ord noprint"><button type="button" class="chip" data-act="ord" data-day="${d}">${esc(T.ord)}</button></p>` + legsHtml(ys) + `<div class="noprint">${mapLinks(ys)}</div>`
             : ys.length >= 2 ? `<p class="fine noprint">${esc(T.ord_need)}</p>` : "") + "</section>";
      }
      const un = dayItems(0);
      if (un.length) h += `<section class="mt-g mt-dayg" data-day="0"><h2>${esc(T.unplanned)} <small>${esc(f(T.count, { n: un.length }))}</small></h2><ol class="mt-ol mt-drop" data-day="0">` + un.map(x => row(x, ++n)).join("") + "</ol>"
        + (un.filter(x => x.ll).length >= 2 ? `<p class="mt-ord noprint"><button type="button" class="chip" data-act="ord" data-day="0">${esc(T.ord)}</button></p>` + legsHtml(un) + `<div class="noprint">${mapLinks(un)}</div>` : "") + "</section>";
      h += `<p class="mt-days"><button type="button" class="chip" data-act="addday">+ ${esc(T.add_day)}</button>`
        + (st.days > 1 && !dayItems(st.days).length ? ` <button type="button" class="chip ghost" data-act="rmday">${esc(T.rm_day)}</button>` : "") + "</p>";
    }
    list.innerHTML = h;
    calPanel();
    // 一番上の「上へ」・一番下の「下へ」は押せない形に（押しても何も起きないボタンを残さない。PRINCIPLES 6a）
    list.querySelectorAll(".mt-ol").forEach(ol => { const its = ol.querySelectorAll(":scope > .mt-it");
      its.forEach((li, i) => { const u = li.querySelector('[data-act="up"]'), d = li.querySelector('[data-act="down"]'); if (u) u.disabled = i === 0; if (d) d.disabled = i === its.length - 1; }); });
    drawMap();
  }

  // ---------- 操作 ----------
  const itemOf = el => { const li = el.closest(".mt-it"); return li && st.items[li.dataset.k]; };
  function renumber(d) { dayItems(d).forEach((x, i) => { x.o = i; }); }
  list.addEventListener("click", e => {
    const b = e.target.closest("[data-act]"); if (!b || b.tagName === "SELECT" || b.tagName === "TEXTAREA" || b.tagName === "INPUT") return;
    const a = b.dataset.act;
    if (a.startsWith("fx")) { fxClick(b, a); return; }
    if (a === "addday") { st.days = Math.min(14, st.days + 1); save(); render(); return; }
    if (a === "rmday") { st.days = Math.max(1, st.days - 1); save(); render(); return; }
    if (a === "ord") { const d = parseInt(b.dataset.day, 10) || 0, no = orderDay(d); render();
      const sec = list.querySelector(`.mt-dayg[data-day="${d}"]`); if (sec) { const p = document.createElement("p"); p.className = "mt-okmsg"; p.setAttribute("role", "status");
        p.textContent = T.ord_done + (no ? " " + f(T.ord_nopos, { n: no }) : ""); sec.querySelector("h2").after(p); const bt = sec.querySelector('[data-act="ord"]'); if (bt) bt.focus(); } return; }
    const x = itemOf(b); if (!x) return;
    if (a === "del") { delete st.items[x.k]; J.track("unsave", x.k); }
    if (a === "up" || a === "down") {
      renumber(x.d);
      const ys = dayItems(x.d), i = ys.indexOf(x), j = a === "up" ? i - 1 : i + 1;
      if (j < 0 || j >= ys.length) return;
      [ys[i].o, ys[j].o] = [ys[j].o, ys[i].o];
    }
    save(); render();
    if (a === "up" || a === "down") { const li = list.querySelector(`.mt-it[data-k="${CSS.escape(x.k)}"]`), nb = li && li.querySelector(`[data-act="${a}"]`);
      if (nb && !nb.disabled) nb.focus(); else if (li) { const ob = li.querySelector(`[data-act="${a === "up" ? "down" : "up"}"]`); if (ob) ob.focus(); } }
  });
  function fxClick(b, a) {
    const li = b.closest(".fx-it"), x = li && st.items[li.dataset.k], fr = b.closest(".fx-fr");
    if (a === "fxc" && x) {
      fx.c[x.k] = b.dataset.c; fxSave(); render();
      const nb = list.querySelector(`.fx-it[data-k="${CSS.escape(x.k)}"] [data-c="${b.dataset.c}"]`); if (nb) nb.focus();
    } else if (a === "fxadd") {
      fx.fr.push({ i: fid(), d: parseInt(b.dataset.day, 10) || 1, len: "2h" }); fx.fr = fx.fr.slice(0, 60); fxSave(); render();
      const sel = list.querySelector(`.fx-day[data-day="${b.dataset.day}"] .fx-fr:last-child select`); if (sel) sel.focus();
    } else if (a === "fxrm" && fr) {
      fx.fr = fx.fr.filter(y => y.i !== fr.dataset.i); fxSave(); render();
    } else if (a === "fxprint") {
      J.track("flex_plan_shared", "print"); print();
    } else if (a === "fxshare") {
      const box = list.querySelector(".fx-sharebox"); box.hidden = false; box.querySelector(".fx-shurl").value = fxUrl(); J.track("flex_plan_shared", "link");
    } else if (a === "fxcopy") {
      const out = list.querySelector(".fx-shurl"); out.select();
      const done = () => { b.textContent = T.copied; setTimeout(() => { b.textContent = T.copy; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(done, () => { document.execCommand("copy"); done(); }); else { document.execCommand("copy"); done(); }
    }
  }
  list.addEventListener("change", e => {
    const tmI = e.target.closest('input[data-act="fxt"]');
    if (tmI) { const li = tmI.closest(".fx-it"), x = li && st.items[li.dataset.k]; if (!x) return;
      if (okTime(tmI.value)) fx.tm[x.k] = pad(tmI.value); else delete fx.tm[x.k];
      fxSave(); render(); const ni = list.querySelector(`.fx-it[data-k="${CSS.escape(x.k)}"] input[data-act="fxt"]`); if (ni) ni.focus(); return; }
    const lenS = e.target.closest('select[data-act="fxlen"]');
    if (lenS) { const fr = fx.fr.find(y => y.i === lenS.closest(".fx-fr").dataset.i); if (fr && LENS.includes(lenS.value)) { fr.len = lenS.value; fxSave(); render(); } return; }
    const s = e.target.closest('select[data-act="day"]'); if (!s) return;
    const x = itemOf(s); if (!x) return;
    const d = parseInt(s.value, 10) || 0;
    x.o = dayItems(d).length + 1; x.d = d; save(); render();
  });
  let nt = 0;
  list.addEventListener("input", e => {
    const t = e.target.closest("textarea.mt-note"); if (!t) return;
    const x = itemOf(t); if (!x) return;
    x.m = J.clean(t.value, 500);
    const p = t.nextElementSibling; if (p && p.classList.contains("mt-pnote")) p.textContent = x.m;
    clearTimeout(nt); nt = setTimeout(save, 300);
  });
  list.addEventListener("focusout", e => { if (e.target.closest("textarea.mt-note")) { clearTimeout(nt); save(); } });
  // ドラッグで日を移す・並べ替える（パソコン）。スマホは日にちの欄と ↑↓ で
  let drag = null;
  list.addEventListener("dragstart", e => { const li = e.target.closest && e.target.closest(".mt-it"); if (!li) return; drag = li.dataset.k; li.classList.add("dragging"); e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", drag); } catch (er) {} });
  list.addEventListener("dragend", e => { const li = e.target.closest && e.target.closest(".mt-it"); if (li) li.classList.remove("dragging"); drag = null; });
  list.addEventListener("dragover", e => { if (drag && e.target.closest(".mt-dayg")) e.preventDefault(); });
  list.addEventListener("drop", e => {
    const zone = e.target.closest(".mt-dayg"); if (!drag || !zone) return;
    e.preventDefault();
    const x = st.items[drag]; if (!x) return;
    const d = parseInt(zone.dataset.day, 10) || 0, before = e.target.closest(".mt-it");
    x.d = d;
    const ys = dayItems(d).filter(y => y !== x);
    const at = before ? ys.indexOf(st.items[before.dataset.k]) : -1;
    ys.splice(at < 0 ? ys.length : at, 0, x);
    ys.forEach((y, i) => { y.o = i; });
    save(); render();
  });
  R.querySelectorAll(".mt-tab").forEach(b => b.addEventListener("click", () => { view = b.dataset.v; try { localStorage.setItem("jj_trip_view", view); } catch (e) {} render(); }));

  // ---------- 書き出し・読み込み ----------
  const pack = withNotes => all().map(x => ({ k: x.k, n: x.n, a: x.a, an: x.an, ll: x.ll, u: x.u, t: x.t, d: x.d, o: x.o, m: withNotes ? x.m : "", at: x.at }));
  const msg = $("#mt-msg");
  $("#mt-exp").addEventListener("click", () => {
    const body = JSON.stringify({ app: "jimoto-japan-trip", v: 1, days: st.days, items: pack(true) }, null, 1);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
    a.download = "jimoto-trip-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    J.track("trip", "export");
  });
  $("#mt-imp").addEventListener("change", e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (file.size > 1000000) { msg.textContent = T.imp_bad; return; }
    const r = new FileReader();
    r.onload = () => {
      try {
        const v = JSON.parse(String(r.result));
        if (!v || v.app !== "jimoto-japan-trip" || !Array.isArray(v.items)) throw new Error("bad");
        st = J.load(); const n = J.merge(st, v.items, v.days); save(); render();
        msg.textContent = f(T.imp_ok, { n }); J.track("trip", "import");
      } catch (er) { msg.textContent = T.imp_bad; }
      e.target.value = "";
    };
    r.readAsText(file);
  });
  // 共有リンク：[id, 名前, エリア, エリア名, 緯度, 経度, ページ, 種類, 日, 順, メモ] を JSON → UTF-8 → base64url にして # の後ろへ
  const b64e = s => { const u = new TextEncoder().encode(s); let b = ""; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const b64d = s => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/")); return new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))); };
  function shareUrl(withNotes) {
    const rows = pack(withNotes).map(x => [x.k, x.n, x.a, x.an, x.ll ? x.ll[0] : 0, x.ll ? x.ll[1] : 0, x.u, x.t, x.d, x.o, x.m || ""]);
    return location.href.split("#")[0] + "#s=" + b64e(JSON.stringify({ v: 1, d: st.days, i: rows }));
  }
  function unpack(s) {
    const v = JSON.parse(b64d(s));
    if (!v || v.v !== 1 || !Array.isArray(v.i)) throw new Error("bad");
    return { days: v.d, items: v.i.slice(0, 300).map(r => Array.isArray(r) ? { k: r[0], n: r[1], a: r[2], an: r[3], ll: r[4] ? [r[4], r[5]] : null, u: r[6], t: r[7], d: r[8], o: r[9], m: r[10], at: Date.now() } : null).filter(Boolean) };
  }
  const shBox = $("#mt-sharebox");
  function showShare() { $("#mt-shurl").value = shareUrl($("#mt-shn").checked); shBox.hidden = false; }
  $("#mt-share").addEventListener("click", () => { showShare(); J.track("trip", "share"); });
  $("#mt-shn").addEventListener("change", showShare);
  $("#mt-copy").addEventListener("click", () => {
    const out = $("#mt-shurl"); out.select();
    const done = () => { $("#mt-copy").textContent = T.copied; setTimeout(() => { $("#mt-copy").textContent = T.copy; }, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(out.value).then(done, () => { document.execCommand("copy"); done(); }); else { document.execCommand("copy"); done(); }
  });
  $("#mt-print").addEventListener("click", () => { J.track("trip", "print"); print(); });
  $("#mt-clear").addEventListener("click", () => { if (!confirm(T.clear_q)) return; st.items = {}; st.days = 3; save(); fx = { c: {}, tm: {}, fr: [] }; try { localStorage.removeItem(FK); } catch (e) {} offDrop(true); render(); });

  // ---------- 通信がなくても開ける（sw.js。押したときだけ登録。控えは Cache Storage の jj-off-pages、この端末の中だけ） ----------
  const OFFC = "jj-off-pages", SWU = J.ROOT + "sw.js", offOK = "serviceWorker" in navigator && "caches" in window && location.protocol !== "file:";
  const offBox = document.createElement("div"); offBox.className = "mt-off noprint";
  $(".mt-tb").after(offBox);
  function offUrls() {
    const u = new Set([location.href.split("#")[0], J.MROOT + "mytrip.html", J.ROOT + "save.js", J.ROOT + "mytrip.js", J.ROOT + "style.css", J.ROOT + "signal.js", J.ROOT + "flight.js", J.ROOT + "cal.js",
      J.ROOT + "vendor/leaflet/leaflet.js", J.ROOT + "vendor/leaflet/leaflet.css"]);
    for (const x of all()) if (x.u && J.okPath(x.u)) u.add(J.LROOT + x.u);
    return [...u];
  }
  async function offDraw() {
    if (!offOK) { offBox.innerHTML = `<p class="fine">${esc(T.off_no)}</p>`; return; }
    const reg = await navigator.serviceWorker.getRegistration(J.ROOT).catch(() => null), has = reg && await caches.has(OFFC);
    const n = has ? (await (await caches.open(OFFC)).keys()).filter(r => /\.html$|\/$/.test(new URL(r.url).pathname)).length : 0;
    offBox.innerHTML = has ? `<p class="fine mt-offon">${esc(f(T.off_on, { n }))}</p><button type="button" class="chip" data-off="save">${esc(T.off_up)}</button> <button type="button" class="chip ghost" data-off="rm">${esc(T.off_rm)}</button>`
      : `<button type="button" class="chip" data-off="save">${esc(T.off)}</button>`;
  }
  async function offSave() {
    const msg = $("#mt-msg"); msg.textContent = T.off_busy;
    try {
      await navigator.serviceWorker.register(SWU, { scope: J.ROOT });
      const c = await caches.open(OFFC); await c.keys().then(ks => Promise.all(ks.map(k => c.delete(k))));
      const us = offUrls(); let n = 0;
      const parts = new Set();   // ページが読む同じサイトの CSS・JS も控える（外のホストのものは入れない）
      for (const u of us) { try { const res = await fetch(u, { cache: "no-cache" }); if (!res.ok) continue;
        if (/\.html$/.test(new URL(u).pathname)) { n++; const tx = await res.clone().text();
          for (const m of tx.matchAll(/<(?:script[^>]*\ssrc|link[^>]*rel="stylesheet"[^>]*\shref)="([^"#?]+\.(?:js|css))"/g)) { const a = new URL(m[1], u); if (a.origin === location.origin) parts.add(a.href); } }
        await c.put(u, res); } catch (e) {} }
      for (const u of parts) { if (us.includes(u)) continue; try { const res = await fetch(u, { cache: "no-cache" }); if (res.ok) await c.put(u, res); } catch (e) {} }
      msg.textContent = f(T.off_ok, { n }); J.track("trip", "offline");
    } catch (e) { msg.textContent = T.off_no; }
    offDraw();
  addEventListener("beforeprint", () => list.querySelectorAll(".mt-legs").forEach(d => { d.open = true; }));
  }
  async function offDrop(quiet) {
    if (!offOK) return;
    try { await caches.delete(OFFC); const reg = await navigator.serviceWorker.getRegistration(J.ROOT); if (reg && /\/sw\.js$/.test((reg.active || reg.installing || reg.waiting || {}).scriptURL || "")) await reg.unregister(); } catch (e) {}
    if (!quiet) $("#mt-msg").textContent = T.off_rmok;
    offDraw();
  }
  offBox.addEventListener("click", e => { const b = e.target.closest("[data-off]"); if (!b) return; if (b.dataset.off === "save") offSave(); else offDrop(false); });
  offDraw();

  // 共有リンクで開いたとき：一覧を見せて、加えるかを選んでもらう（勝手に加えない）
  function sharedIn() {
    const m = location.hash.match(/^#s=([A-Za-z0-9_-]+)$/), box = $("#mt-shared");
    if (!m) { box.hidden = true; return; }
    let v; try { v = unpack(m[1]); } catch (e) { box.hidden = true; return; }
    const xs = v.items.map(J.norm).filter(Boolean);
    if (!xs.length) { box.hidden = true; return; }
    box.innerHTML = `<h2>${esc(f(T.shared_h, { n: xs.length }))}</h2><ol>` + xs.map(x => `<li><a href="${esc(href(x))}">${esc(x.n)}</a> <small>${esc([x.an, x.d ? f(T.day, { n: x.d }) : ""].filter(Boolean).join(" · "))}</small>${x.m ? `<p>${esc(x.m)}</p>` : ""}</li>`).join("") + "</ol>"
      + `<p class="mt-shact"><button type="button" class="btn" id="mt-shadd">${esc(T.shared_add)}</button> <button type="button" class="chip ghost" id="mt-shx">${esc(T.shared_close)}</button></p>`;
    box.hidden = false;
    const close = () => { box.hidden = true; history.replaceState(null, "", location.pathname + location.search); };
    box.querySelector("#mt-shadd").addEventListener("click", () => { st = J.load(); const n = J.merge(st, xs, v.days); save(); render(); close(); msg.textContent = f(T.shared_ok, { n }); J.track("trip", "share_add"); });
    box.querySelector("#mt-shx").addEventListener("click", close);
  }

  // ---------- 地図（Leaflet・OpenStreetMap。読めないときは点と名前の図。印刷も図） ----------
  let map = null, layer = null, failed = false;
  function svgMap(ps) {
    const W = Math.max(320, Math.min(900, R.clientWidth || 600)), H = Math.round(Math.min(420, W * 0.66)), pad = 34;
    const lat0 = ps.reduce((t, x) => t + x.ll[0], 0) / ps.length, k = Math.cos(lat0 * Math.PI / 180);
    const P = x => [x.ll[1] * k, -x.ll[0]], xs = ps.map(P);
    const minx = Math.min(...xs.map(p => p[0])), maxx = Math.max(...xs.map(p => p[0])), miny = Math.min(...xs.map(p => p[1])), maxy = Math.max(...xs.map(p => p[1]));
    const sx = Math.max(maxx - minx, 0.01), sy = Math.max(maxy - miny, 0.008), sc = Math.min((W - 2 * pad) / sx, (H - 2 * pad) / sy);
    const tx = p => [W / 2 + (p[0] - (minx + maxx) / 2) * sc, H / 2 + (p[1] - (miny + maxy) / 2) * sc];
    let h = `<svg class="mt-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T.map_h)}"><rect width="${W}" height="${H}" rx="12" class="bg"/>`;
    ps.forEach((x, i) => {
      const [a, b] = tx(P(x)), right = a < W * 0.62;
      h += `<g><circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="10" style="fill:${DAYC[x.d % DAYC.length]};stroke:#fff;stroke-width:2"/><text x="${a.toFixed(1)}" y="${(b + 4).toFixed(1)}" text-anchor="middle" class="mt-sn" style="fill:#fff;stroke:none;font-size:11px;font-weight:800">${x._n}</text>`
        + `<text x="${(a + (right ? 14 : -14)).toFixed(1)}" y="${(b + 4).toFixed(1)}" text-anchor="${right ? "start" : "end"}" class="mt-sl">${esc(x.n.slice(0, 18))}</text></g>`;
    });
    return h + "</svg>";
  }
  function drawMap() {
    // 一覧と同じ番号
    const ps = [...list.querySelectorAll(".mt-it")].map((li, i) => { const x = st.items[li.dataset.k]; if (x) x._n = i + 1; return x; }).filter(x => x && x.ll);
    const cap = $("#mt-mapnote"), fb = $("#mt-svgmap");
    if (!ps.length) { mapBox.hidden = true; fb.innerHTML = ""; cap.textContent = all().length ? T.map_none : ""; return; }
    cap.textContent = "";
    fb.innerHTML = svgMap(ps);
    if (failed || typeof window.L === "undefined") { mapBox.hidden = true; fb.classList.add("show"); return; }
    mapBox.hidden = false; fb.classList.remove("show");
    const Lf = window.L;
    if (!map) {
      map = Lf.map(mapBox, { scrollWheelZoom: false, maxZoom: 17 });
      let errs = 0, ok = 0;
      const off = () => { if (failed || !map) return; failed = true; try { map.remove(); } catch (e) {} map = null; layer = null; drawMap(); };
      Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 17, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' })
        .on("tileload", () => { ok++; }).on("tileerror", () => { if (++errs >= 6 && !ok) off(); }).addTo(map);
      setTimeout(() => { if (!ok && errs) off(); }, 4000);   // 地図のタイルが読めない（通信が弱い・つながらない）ときは、点と名前の図に
    }
    if (layer) layer.remove();
    layer = Lf.layerGroup().addTo(map);
    const ll = [];
    ps.forEach(x => {
      const m = Lf.marker(x.ll, { title: x.n, icon: Lf.divIcon({ className: "mt-pin", html: `<span style="background:${DAYC[x.d % DAYC.length]}">${x._n}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }) });
      m.bindPopup(() => { const d = document.createElement("div"), a = document.createElement("a"); a.href = href(x); a.textContent = x.n; d.appendChild(a); return d; });
      m.addTo(layer); ll.push(x.ll);
    });
    if (ll.length === 1) map.setView(ll[0], 15); else map.fitBounds(ll, { padding: [30, 30], maxZoom: 15 });
    setTimeout(() => map && map.invalidateSize(), 60);
  }

  addEventListener("storage", e => { if (e.key === "jj_trip_v1") { st = J.load(); render(); } if (e.key === FK) { fx = fxLoad(); render(); } });
  addEventListener("hashchange", () => { flexIn().then(done => { if (!done) sharedIn(); }); });
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (map) drawMap(); }, 250); });
  if (!["area", "day", "plan"].includes(view)) view = "area";
  render(); flexIn().then(done => { if (!done) sharedIn(); });
})();
