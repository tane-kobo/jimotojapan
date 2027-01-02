// Jimoto Japan：旅帳（tripbook.html）。行った地図・行きたいリスト（エリア × 季節）・次の旅の候補。scripts/trip_tripbook.py が data/sites/hotel-total/tripbook.js に写す。手で直すのはこのファイル。
// すべてこの端末の中で動く。サーバーへは何も送らない（数えるのは種類と件数の区分だけ：wish_add・trip_visited・album_add・next_view・next_pick・trip_share）。
// 保存（localStorage）：
//   jj_wish_v1  {v:1, a: {エリア: {s: "spring"|"summer"|"autumn"|"winter"|"any", at: 時刻}}}（100件まで）
//   jj_visit_v1 {v:1, t: [{id, m: "YYYY-MM", a: [エリア…20まで], tip: ひとこと80字まで, al: 共有アルバムの https リンク（任意）, at: 時刻}]}（100件まで）
//   どちらも jimoto-sync.js の自分だけの箱の品（wish・visit）。同期の公開は off のまま。
// 次の旅の候補：行った所・行きたいリスト・選んだ季節・近さ・種類の好みだけで点を付ける（並びに紹介料・提携・人気は使わない）。理由を必ず添える。
// 位置（GPS）は読まない。写真は入れない（共有アルバムのリンクを新しいタブで開くだけ。リンクの先は読まない）。
(() => {
  "use strict";
  const R = document.getElementById("tripbook"), C = typeof TB_CFG !== "undefined" ? TB_CFG : null;
  if (!R || !C) return;
  const LG = ["ja", "en", "ko", "zh-Hant", "zh-Hans"].includes(C.lang) ? C.lang : "en";
  const TX = {
    ja: {
      season: { spring: "春（3〜5月）", summer: "夏（6〜8月）", autumn: "秋（9〜11月）", winter: "冬（12〜2月）", any: "いつでも" },
      kind: { city: "街なか", city_district: "都市の一角", heritage: "歴史の町並み", onsen: "温泉", regional_hub: "地方の拠点", resort: "海・リゾート", nature: "自然" },
      region: { hokkaido: "北海道", tohoku: "東北", kanto: "関東", chubu: "中部", kansai: "近畿", chugoku: "中国", shikoku: "四国", kyushu: "九州", okinawa: "沖縄" },
      when: "いつ行く？", next_p: "並びは、あなたの行った所・行きたいリスト・季節・近さだけで、この端末の中で決めます。予約サイトの紹介料や人気は並びに使いません。",
      next_none: "行った所か行きたい所を1つ入れると、ここに候補が出ます。", next_zero: "この季節に合う候補が見つかりませんでした。季節を「いつでも」にしてみてください。",
      why_wish: "行きたいリスト（{s}）に入れています", why_near: "行った{a}から約{km}km、まだ行っていない", why_nearw: "行きたい{a}から約{km}km", why_kind: "行った所に多い「{k}」の旅", why_cal: "{s}の暦：{e}", why_new: "まだ行っていない地方（{r}）", why_ski: "冬：スキー場のあるエリア",
      see: "エリアを見る", add_wish: "＋ 行きたい", wished: "✓ 行きたい", cal_en: "",
      wish_p: "行きたいエリアに「いつ頃」を付けておくと、その季節の行事と合わせて思い出せます。", area_ph: "エリアの名前（例：金沢、別府）", area_l: "エリア", season_l: "いつ頃",
      add: "足す", rm: "外す", empty: "まだありません。", saved: "旅に足したエリアから：", now: "次に来る季節", ev: "この季節の暦", mon: "月の特集", unknown: "そのエリアが見つかりませんでした。候補から選んでください。", dup: "もう入っています。",
      feat: { sakura: "桜", "autumn-leaves": "紅葉", snow: "雪", "new-year": "年末年始" }, months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
      map_p: "行ったエリアに印を付けると、都道府県が塗られます。位置の記録は自動では取りません（付けるのはあなたです）。", stat: "{p} 都道府県・{a} エリア", lg_v: "行った", lg_w: "行きたい", map_none: "まだ印がありません。下の「行った旅を足す」から付けられます。",
      trip_add: "行った旅を足す", areas_l: "行ったエリア（いくつでも）", month_l: "いつ（年と月）", tip_l: "ひとことのコツ（80字まで・任意）", tip_ph: "例：伏見稲荷は朝7時前なら空いていた",
      album_l: "共有アルバムのリンク（任意）", album_ph: "https://photos.app.goo.gl/… など", album_p: "Google フォト・iCloud・LINE などで作った共有アルバムのリンクです。押すと新しいタブで開くだけで、中身はこちらでは読みません。",
      album_bad: "https:// で始まるリンクを入れてください。", need_area: "エリアを1つ以上入れてください。", save: "保存する", from_trip: "旅のメモのエリアを入れる", from_trip_none: "旅のメモに、エリアの分かる所がありません。",
      saved_ok: "保存しました。行った地図と次の旅の候補に入りました。", trips_none: "まだ行った旅はありません。", album: "アルバムを開く ↗", share: "この旅を送る", del: "消す", del_q: "この旅の記録を消しますか？",
      share_t: "{m}、{a}へ行きました。", share_tip: "コツ：{t}", copied: "送る文をコピーしました。Instagram・LINE などに貼れます。", share_note: "送る文に入るのは、月・エリアの名前・ひとことと、エリアのページのリンクだけです（アルバムのリンクは入りません）。",
      up_h: "これからの旅", up_open: "旅のメモを開く", up_nod: "日付はまだ決めていません", start_v: "行った所を入れる", start_w: "行きたい所を入れる", load_err: "読み込めませんでした。通信のある所で、もう一度お試しください。", retry: "もう一度読み込む", from_ok: "旅のメモのエリアを入れました。月を確かめて「保存する」を押してください。", ph: "写真", map_none0: "まだ印がありません。", ym: "{y}年{m}月", sep: "・" },
    en: {
      season: { spring: "Spring (Mar\u2013May)", summer: "Summer (Jun\u2013Aug)", autumn: "Autumn (Sep\u2013Nov)", winter: "Winter (Dec\u2013Feb)", any: "Any time" },
      kind: { city: "city centre", city_district: "city neighbourhood", heritage: "historic town", onsen: "hot spring", regional_hub: "regional hub", resort: "beach & resort", nature: "nature" },
      region: { hokkaido: "Hokkaido", tohoku: "Tohoku", kanto: "Kanto", chubu: "Chubu", kansai: "Kansai", chugoku: "Chugoku", shikoku: "Shikoku", kyushu: "Kyushu", okinawa: "Okinawa" },
      when: "When will you go?", next_p: "The order uses only where you've been, your wishlist, the season and distance, worked out on this device. Booking-site commissions and popularity play no part.",
      next_none: "Add one place you've been or want to visit and ideas will appear here.", next_zero: "No ideas match this season. Try \u201cAny time\u201d.",
      why_wish: "On your wishlist ({s})", why_near: "About {km} km from {a}, where you've been; new to you", why_nearw: "About {km} km from {a} on your wishlist", why_kind: "You often go for \u201c{k}\u201d", why_cal: "{s} calendar: {e}", why_new: "A region you haven't been to ({r})", why_ski: "Winter: an area with ski slopes",
      see: "See the area", add_wish: "+ Want to go", wished: "\u2713 On wishlist", cal_en: "",
      wish_p: "Give each area a rough \u201cwhen\u201d and you'll be reminded of it alongside that season's events.", area_ph: "Area name (e.g. Kanazawa, Beppu)", area_l: "Area", season_l: "When",
      add: "Add", rm: "Remove", empty: "Nothing yet.", saved: "From areas you added to your trip:", now: "Coming season", ev: "This season's calendar", mon: "Month guides", unknown: "Couldn't find that area. Pick one from the suggestions.", dup: "Already on the list.",
      feat: { sakura: "Cherry blossom", "autumn-leaves": "Autumn leaves", snow: "Snow", "new-year": "New Year" }, months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
      map_p: "Mark the areas you've been and their prefectures fill in. Nothing is tracked automatically \u2014 you add the marks yourself.", stat: "{p} prefectures \u00b7 {a} areas", lg_v: "Been", lg_w: "Want to go", map_none: "No marks yet. Add them under \u201cAdd a past trip\u201d below.",
      trip_add: "Add a past trip", areas_l: "Areas you went to (as many as you like)", month_l: "When (year and month)", tip_l: "One tip (up to 80 characters, optional)", tip_ph: "e.g. Fushimi Inari was quiet before 7 am",
      album_l: "Shared-album link (optional)", album_ph: "https://photos.app.goo.gl/\u2026 etc.", album_p: "A shared-album link from Google Photos, iCloud, LINE or similar. Tapping it opens the album in a new tab; we never read its contents.",
      album_bad: "Enter a link that starts with https://.", need_area: "Add at least one area.", save: "Save", from_trip: "Use the areas in My trip", from_trip_none: "My trip has no places with a known area.",
      saved_ok: "Saved. It now counts on your map and in next-trip ideas.", trips_none: "No past trips yet.", album: "Open album \u2197", share: "Share this trip", del: "Delete", del_q: "Delete this trip record?",
      share_t: "{m}: I went to {a}.", share_tip: "Tip: {t}", copied: "Copied the text. Paste it into Instagram, LINE or anywhere.", share_note: "The shared text holds only the month, area names, your tip and a link to the area page (not the album link).",
      up_h: "Coming up", up_open: "Open My trip", up_nod: "No dates yet", start_v: "Add places you've been", start_w: "Add places you want to go", load_err: "Couldn't load this page's data. Try again when you have a connection.", retry: "Try again", from_ok: "We've added the areas from My trip. Check the month and tap Save.", ph: "Photo", map_none0: "No marks yet.", ym: "{m} {y}", sep: ", " },
    ko: {
      season: { spring: "봄(3~5월)", summer: "여름(6~8월)", autumn: "가을(9~11월)", winter: "겨울(12~2월)", any: "언제든" },
      kind: { city: "시내", city_district: "도시의 한 구역", heritage: "역사 거리", onsen: "온천", regional_hub: "지방 거점", resort: "바다·리조트", nature: "자연" },
      region: { hokkaido: "홋카이도", tohoku: "도호쿠", kanto: "간토", chubu: "주부", kansai: "간사이", chugoku: "주고쿠", shikoku: "시코쿠", kyushu: "규슈", okinawa: "오키나와" },
      when: "언제 가나요?", next_p: "순서는 다녀온 곳·가고 싶은 리스트·계절·거리만으로 이 기기 안에서 정합니다. 예약 사이트 수수료나 인기는 순서에 쓰지 않습니다.",
      next_none: "다녀온 곳이나 가고 싶은 곳을 하나 넣으면 여기에 후보가 나옵니다.", next_zero: "이 계절에 맞는 후보를 찾지 못했습니다. 계절을 「언제든」으로 바꿔 보세요.",
      why_wish: "가고 싶은 리스트({s})에 있음", why_near: "다녀온 {a}에서 약 {km}km, 아직 안 가 봄", why_nearw: "가고 싶은 {a}에서 약 {km}km", why_kind: "다녀온 곳에 많은 「{k}」 여행", why_cal: "{s} 일정: {e}", why_new: "아직 안 가 본 지방({r})", why_ski: "겨울: 스키장이 있는 지역",
      see: "지역 보기", add_wish: "＋ 가고 싶음", wished: "✓ 가고 싶음", cal_en: "(영어)",
      wish_p: "가고 싶은 지역에 「언제쯤」을 붙여 두면 그 계절의 행사와 함께 떠올릴 수 있습니다.", area_ph: "지역 이름(예: 가나자와, 벳푸)", area_l: "지역", season_l: "언제쯤",
      add: "더하기", rm: "빼기", empty: "아직 없습니다.", saved: "여행에 더한 지역에서:", now: "다가오는 계절", ev: "이 계절의 일정", mon: "월별 특집(영어)", unknown: "그 지역을 찾지 못했습니다. 후보에서 고르세요.", dup: "이미 들어 있습니다.",
      feat: { sakura: "벚꽃", "autumn-leaves": "단풍", snow: "눈", "new-year": "연말연시" }, months: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
      map_p: "다녀온 지역에 표시하면 도도부현이 칠해집니다. 위치는 자동으로 기록하지 않습니다(표시는 직접 합니다).", stat: "{p}개 도도부현·{a}개 지역", lg_v: "다녀옴", lg_w: "가고 싶음", map_none: "아직 표시가 없습니다. 아래 「다녀온 여행 더하기」에서 붙일 수 있습니다.",
      trip_add: "다녀온 여행 더하기", areas_l: "다녀온 지역(몇 개든)", month_l: "언제(연·월)", tip_l: "한마디 팁(80자까지·선택)", tip_ph: "예: 후시미이나리는 아침 7시 전이면 한산했다",
      album_l: "공유 앨범 링크(선택)", album_ph: "https://photos.app.goo.gl/… 등", album_p: "Google 포토·iCloud·LINE 등에서 만든 공유 앨범 링크입니다. 누르면 새 탭에서 열릴 뿐이고, 내용은 저희가 읽지 않습니다.",
      album_bad: "https:// 로 시작하는 링크를 넣어 주세요.", need_area: "지역을 하나 이상 넣어 주세요.", save: "저장", from_trip: "내 여행의 지역 넣기", from_trip_none: "내 여행에 지역을 알 수 있는 곳이 없습니다.",
      saved_ok: "저장했습니다. 다녀온 지도와 다음 여행 후보에 들어갔습니다.", trips_none: "아직 다녀온 여행이 없습니다.", album: "앨범 열기 ↗", share: "이 여행 보내기", del: "지우기", del_q: "이 여행 기록을 지울까요?",
      share_t: "{m}에 {a}에 다녀왔습니다.", share_tip: "팁: {t}", copied: "보낼 문장을 복사했습니다. Instagram·카카오톡 등에 붙여 넣을 수 있습니다.", share_note: "보내는 문장에는 월·지역 이름·한마디와 지역 페이지 링크만 들어갑니다(앨범 링크는 들어가지 않습니다).",
      up_h: "다가오는 여행", up_open: "내 여행 열기", up_nod: "날짜는 아직 정하지 않았습니다", start_v: "다녀온 곳 넣기", start_w: "가고 싶은 곳 넣기", load_err: "불러오지 못했습니다. 인터넷이 되는 곳에서 다시 시도해 주세요.", retry: "다시 불러오기", from_ok: "내 여행의 지역을 넣었습니다. 월을 확인하고 「저장」을 누르세요.", ph: "사진", map_none0: "아직 표시가 없습니다.", ym: "{y}년 {m}월", sep: "·" },
    "zh-Hant": {
      season: { spring: "春（3〜5月）", summer: "夏（6〜8月）", autumn: "秋（9〜11月）", winter: "冬（12〜2月）", any: "任何時候" },
      kind: { city: "市中心", city_district: "都市的一角", heritage: "歷史街區", onsen: "溫泉", regional_hub: "地方據點", resort: "海邊・度假", nature: "自然" },
      region: { hokkaido: "北海道", tohoku: "東北", kanto: "關東", chubu: "中部", kansai: "近畿", chugoku: "中國地方", shikoku: "四國", kyushu: "九州", okinawa: "沖繩" },
      when: "什麼時候去？", next_p: "排列只看你去過的地方、想去清單、季節與距離，在這台裝置裡決定。訂房網站的佣金與人氣不會影響排列。",
      next_none: "放入一個去過或想去的地方，這裡就會出現候選。", next_zero: "找不到符合這個季節的候選。請把季節改成「任何時候」。",
      why_wish: "在想去清單（{s}）裡", why_near: "離去過的{a}約 {km} km，還沒去過", why_nearw: "離想去的{a}約 {km} km", why_kind: "你去過的地方多是「{k}」", why_cal: "{s}的行事曆：{e}", why_new: "還沒去過的地方（{r}）", why_ski: "冬天：有滑雪場的地區",
      see: "看這個地區", add_wish: "＋ 想去", wished: "✓ 想去", cal_en: "（英文）",
      wish_p: "替想去的地區加上「大概什麼時候」，就能和那個季節的活動一起想起來。", area_ph: "地區名稱（例：金澤、別府）", area_l: "地區", season_l: "大概什麼時候",
      add: "加入", rm: "移除", empty: "還沒有。", saved: "從加入旅程的地區：", now: "接下來的季節", ev: "這個季節的行事曆", mon: "每月特輯（英文）", unknown: "找不到這個地區，請從候選中選。", dup: "已經在清單裡。",
      feat: { sakura: "櫻花", "autumn-leaves": "紅葉", snow: "雪", "new-year": "年末年初" }, months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
      map_p: "在去過的地區做記號，都道府縣就會塗上顏色。不會自動記錄位置（記號由你自己做）。", stat: "{p} 個都道府縣・{a} 個地區", lg_v: "去過", lg_w: "想去", map_none: "還沒有記號。可以在下面的「加入去過的旅程」做記號。",
      trip_add: "加入去過的旅程", areas_l: "去過的地區（幾個都可以）", month_l: "什麼時候（年與月）", tip_l: "一句小訣竅（80 字以內・可不填）", tip_ph: "例：伏見稻荷早上7點前人很少",
      album_l: "共享相簿的連結（可不填）", album_ph: "https://photos.app.goo.gl/… 等", album_p: "用 Google 相簿、iCloud、LINE 等建立的共享相簿連結。按下只會在新分頁打開，我們不會讀取內容。",
      album_bad: "請輸入以 https:// 開頭的連結。", need_area: "請至少加入一個地區。", save: "儲存", from_trip: "放入我的旅程裡的地區", from_trip_none: "我的旅程裡沒有知道地區的地點。",
      saved_ok: "已儲存。已算進去過的地圖與下一趟旅程的候選。", trips_none: "還沒有去過的旅程。", album: "打開相簿 ↗", share: "傳送這趟旅程", del: "刪除", del_q: "要刪除這筆旅程紀錄嗎？",
      share_t: "{m}去了{a}。", share_tip: "訣竅：{t}", copied: "已複製要傳送的文字，可以貼到 Instagram、LINE 等。", share_note: "傳送的文字只包含月份、地區名稱、一句話與地區頁面的連結（不含相簿連結）。",
      up_h: "接下來的旅程", up_open: "打開我的旅程", up_nod: "還沒決定日期", start_v: "加入去過的地方", start_w: "加入想去的地方", load_err: "無法讀取。請在有網路的地方再試一次。", retry: "重新讀取", from_ok: "已放入我的旅程裡的地區。確認月份後按「儲存」。", ph: "照片", map_none0: "還沒有記號。", ym: "{y}年{m}月", sep: "、" },
    "zh-Hans": {
      season: { spring: "春（3〜5月）", summer: "夏（6〜8月）", autumn: "秋（9〜11月）", winter: "冬（12〜2月）", any: "任何时候" },
      kind: { city: "市中心", city_district: "城市的一角", heritage: "历史街区", onsen: "温泉", regional_hub: "地方据点", resort: "海边・度假", nature: "自然" },
      region: { hokkaido: "北海道", tohoku: "东北", kanto: "关东", chubu: "中部", kansai: "近畿", chugoku: "中国地方", shikoku: "四国", kyushu: "九州", okinawa: "冲绳" },
      when: "什么时候去？", next_p: "排列只看你去过的地方、想去清单、季节与距离，在这台设备里决定。订房网站的佣金与人气不会影响排列。",
      next_none: "放入一个去过或想去的地方，这里就会出现候选。", next_zero: "找不到符合这个季节的候选。请把季节改成「任何时候」。",
      why_wish: "在想去清单（{s}）里", why_near: "离去过的{a}约 {km} km，还没去过", why_nearw: "离想去的{a}约 {km} km", why_kind: "你去过的地方多是「{k}」", why_cal: "{s}的活动日历：{e}", why_new: "还没去过的地方（{r}）", why_ski: "冬天：有滑雪场的地区",
      see: "看这个地区", add_wish: "＋ 想去", wished: "✓ 想去", cal_en: "（英文）",
      wish_p: "给想去的地区加上「大概什么时候」，就能和那个季节的活动一起想起来。", area_ph: "地区名称（例：金泽、别府）", area_l: "地区", season_l: "大概什么时候",
      add: "加入", rm: "移除", empty: "还没有。", saved: "从加入行程的区域：", now: "接下来的季节", ev: "这个季节的活动日历", mon: "每月特辑（英文）", unknown: "找不到这个地区，请从候选中选。", dup: "已经在清单里。",
      feat: { sakura: "樱花", "autumn-leaves": "红叶", snow: "雪", "new-year": "年末年初" }, months: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
      map_p: "在去过的地区做标记，都道府县就会涂上颜色。不会自动记录位置（标记由你自己做）。", stat: "{p} 个都道府县・{a} 个地区", lg_v: "去过", lg_w: "想去", map_none: "还没有标记。可以在下面的「加入去过的旅程」做标记。",
      trip_add: "加入去过的旅程", areas_l: "去过的地区（几个都可以）", month_l: "什么时候（年与月）", tip_l: "一句小窍门（80 字以内・可不填）", tip_ph: "例：伏见稻荷早上7点前人很少",
      album_l: "共享相册的链接（可不填）", album_ph: "https://photos.app.goo.gl/… 等", album_p: "用 Google 相册、iCloud、LINE 等创建的共享相册链接。点击只会在新标签页打开，我们不会读取内容。",
      album_bad: "请输入以 https:// 开头的链接。", need_area: "请至少加入一个地区。", save: "保存", from_trip: "放入我的行程里的地区", from_trip_none: "我的行程里没有知道地区的地点。",
      saved_ok: "已保存。已算进去过的地图与下一趟旅程的候选。", trips_none: "还没有去过的旅程。", album: "打开相册 ↗", share: "发送这趟旅程", del: "删除", del_q: "要删除这条旅程记录吗？",
      share_t: "{m}去了{a}。", share_tip: "窍门：{t}", copied: "已复制要发送的文字，可以粘贴到 Instagram、微信等。", share_note: "发送的文字只包含月份、地区名称、一句话与地区页面的链接（不含相册链接）。",
      up_h: "接下来的旅程", up_open: "打开我的行程", up_nod: "还没决定日期", start_v: "添加去过的地方", start_w: "添加想去的地方", load_err: "无法读取。请在有网络的地方再试一次。", retry: "重新读取", from_ok: "已放入我的行程里的地区。确认月份后点「保存」。", ph: "照片", map_none0: "还没有标记。", ym: "{y}年{m}月", sep: "、" },
  };
  const T = TX[LG];
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = id => document.getElementById(id);
  const sig = (k, v) => { try { const J = window.JJTrip; if (J) J.track(k, v); else if (typeof signal === "function") signal(k, v); } catch (e) {} };
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  const wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} document.dispatchEvent(new CustomEvent("jjbook")); };
  const SEAS = ["spring", "summer", "autumn", "winter"], SM = { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], winter: [12, 1, 2] };
  const seasonOf = m => SEAS.find(s => SM[s].includes(m));
  const FEAT = { sakura: [3, 4, 5], "autumn-leaves": [10, 11, 12], snow: [1, 2], "new-year": [12, 1] };   // data/sites/hotel-total/seasons.json の months と同じ
  const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const WK = "jj_wish_v1", VK = "jj_visit_v1", RE_ID = /^[a-z0-9-]{1,40}$/;

  let A = {}, BYNAME = {}, REG = {}, CAL = {}, CAL_EN = 0, MAP = null, PH = {};
  const areaHref = id => (C.ah && !C.ah.includes(id) ? C.areaEn : C.area) + id + ".html";
  const nameOf = id => (A[id] ? A[id].n : id);
  const label = a => a.n + (a.cn && a.cn !== a.n ? (LG === "en" || LG === "ko" ? " (" + a.cn + ")" : "（" + a.cn + "）") : "");

  // ---------- 保存の読み書き ----------
  function wishLoad() {
    const v = rd(WK), o = { v: 1, a: {} };
    if (v && v.a && typeof v.a === "object") for (const [k, x] of Object.entries(v.a)) if (RE_ID.test(k) && x && Object.keys(o.a).length < 100) o.a[k] = { s: SEAS.includes(x.s) ? x.s : "any", at: +x.at || 0 };
    return o;
  }
  const clean = (s, n) => String(s || "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  const okAlbum = u => { try { const x = new URL(String(u || "").trim()); return x.protocol === "https:" && !!x.hostname && x.href.length <= 300 ? x.href : ""; } catch (e) { return ""; } };
  function visitLoad() {
    const v = rd(VK), o = { v: 1, t: [] };
    for (const x of (v && Array.isArray(v.t) ? v.t : []).slice(-100)) {
      if (!x || typeof x !== "object") continue;
      const a = (Array.isArray(x.a) ? x.a : []).filter(k => RE_ID.test(k)).slice(0, 20);
      if (!a.length) continue;
      o.t.push({ id: String(x.id || "").replace(/[^a-z0-9]/gi, "").slice(0, 16) || Math.random().toString(36).slice(2, 10), m: /^\d{4}-\d{2}$/.test(x.m || "") ? x.m : "", a: [...new Set(a)], tip: clean(x.tip, 80), al: okAlbum(x.al), at: +x.at || 0 });
    }
    return o;
  }
  let W = wishLoad(), V = visitLoad();
  const visited = () => { const s = new Set(); V.t.forEach(t => t.a.forEach(k => s.add(k))); return s; };
  const ym = m => { if (!m) return ""; const [y, mo] = m.split("-"); return f(T.ym, { y, m: LG === "en" ? T.months[+mo - 1] : +mo }); };

  // ---------- 次の旅の候補（端末の中の計算） ----------
  const hav = (a, b) => { const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
  const nowM = new Date().getMonth() + 1;
  let when = seasonOf(((nowM + 1) % 12) + 1);   // 既定は2か月先の季節（計画を始める時期）
  function tripAreas() {
    const J = window.JJTrip, st = J ? J.load() : rd("jj_trip_v1"), s = new Set();
    for (const x of Object.values((st && st.items) || {})) if (x && x.a && A[x.a]) s.add(x.a);
    return s;
  }
  function calIn(id, season) {
    const ms = season === "any" ? null : SM[season];
    return (CAL[id] || []).filter(e => !ms || e[0].some(m => ms.includes(m)));
  }
  function suggest(season) {
    const vs = visited(), ws = Object.keys(W.a).filter(k => A[k]), cur = tripAreas();
    if (!vs.size && !ws.length) return null;
    const kinds = {}; let nk = 0;
    vs.forEach(k => { if (A[k] && A[k].k) { kinds[A[k].k] = (kinds[A[k].k] || 0) + 1; nk++; } });
    const topKind = Object.entries(kinds).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    const vReg = new Set([...vs].map(k => A[k] && REG[A[k].pc]).filter(Boolean));
    const vCity = new Set([...vs].map(k => A[k] && A[k].cn).filter(Boolean));
    const anchorsV = [...vs].filter(k => A[k]), anchorsW = ws;
    const out = [];
    for (const a of Object.values(A)) {
      if (vs.has(a.i) || cur.has(a.i) || (a.hub && !W.a[a.i])) continue;   // 空港・新幹線の駅のエリアは行き先ではなく乗り継ぎの所なので、行きたいリストに無ければ出さない
      let sc = 0; const why = [];
      const w = W.a[a.i];
      if (w) { sc += 3 + (season === "any" || w.s === "any" || w.s === season ? 1 : 0); why.push(f(T.why_wish, { s: T.season[w.s].replace(/[（(].*$/, "").trim() })); }
      let best = null;
      for (const k of anchorsV) { if (A[k].cn && A[k].cn === a.cn) continue; const d = hav([a.la, a.lo], [A[k].la, A[k].lo]); if (d >= 15 && d <= 160 && (!best || d < best.d)) best = { d, k }; }
      if (best) { sc += 0.6 + 2 * (1 - best.d / 160); why.push(f(T.why_near, { a: nameOf(best.k), km: Math.round(best.d) })); }
      else {
        let bw = null;
        for (const k of anchorsW) { if (k === a.i) continue; const d = hav([a.la, a.lo], [A[k].la, A[k].lo]); if (d >= 5 && d <= 80 && (!bw || d < bw.d)) bw = { d, k }; }
        if (bw) { sc += 0.4 + 1.2 * (1 - bw.d / 80); why.push(f(T.why_nearw, { a: nameOf(bw.k), km: Math.round(bw.d) })); }
      }
      if (vCity.has(a.cn) && !w) sc -= 0.8;
      if (a.k === "city_district" && !w) sc -= 0.3;   // 大きな街の一角より、街そのもの・ほかの種類を先に   // 同じ街の別の一角より、まだ行っていない所を先に
      if (topKind && nk >= 2 && a.k === topKind[0] && topKind[1] / nk >= 0.4) { sc += 0.9; why.push(f(T.why_kind, { k: T.kind[a.k] || a.k })); }
      const ev = season === "any" ? [] : calIn(a.i, season);
      if (ev.length) { sc += 0.8; why.push(f(T.why_cal, { s: T.season[season].replace(/[（(].*$/, "").trim(), e: ev[0][1] + (CAL_EN && T.cal_en ? " " + T.cal_en : "") })); }
      if (season === "winter" && a.ski) { sc += 0.5; why.push(T.why_ski); }
      const r = REG[a.pc];
      if (vs.size && r && !vReg.has(r) && sc > 0) { sc += 0.4; why.push(f(T.why_new, { r: T.region[r] || r })); }
      if (sc > 0.9 && why.length) out.push({ a, sc, why });
    }
    out.sort((x, y) => y.sc - x.sc || (x.a.i < y.a.i ? -1 : 1));
    const per = {}, pick = [];
    for (const x of out) { const g = x.a.cn || x.a.i; if ((per[g] = (per[g] || 0) + 1) > 1) continue; /* 1つの街（都市）から1つだけ */ pick.push(x); if (pick.length >= 6) break; }
    return pick;
  }
  // 写真のクレジット（docs/DEVELOPMENT.md「写真のクレジット」）：写真の角の「i」と、ページの下の一覧
  const PCT = C.pc || { btn: "Photo credit", h: "Photo credits", note: "" };
  const crBadge = h => `<div class="ph-cr-w"><details class="ph-cr"><summary aria-label="${esc(PCT.btn)}" title="${esc(PCT.btn)}">i</summary><span class="ph-cr-t">${h}</span></details></div>`;
  let nextSeen = false;
  function drawNext() {
    const box = $("tb-nextb"), res = suggest(when);
    if (res === null) {   // まだ何も無い：説明の文ではなく、次にすることのボタンを（docs/UX_PRINCIPLES.md 1）
      box.innerHTML = `<div class="tb-start"><p>${esc(T.next_none)}</p><p class="tb-act"><button type="button" class="btn" data-go="visit">${esc(T.start_v)}</button> <button type="button" class="chip" data-go="wish">${esc(T.start_w)}</button></p></div>`;
      return;
    }
    let h = `<p class="fine">${esc(T.next_p)}</p><p class="tb-when"><label>${esc(T.when)} <select id="tb-when">` + [...SEAS, "any"].map(s => `<option value="${s}"${s === when ? " selected" : ""}>${esc(T.season[s])}</option>`).join("") + "</select></label></p>";
    if (!res.length) h += `<p class="tb-empty">${esc(T.next_zero)}</p>`;
    else h += `<ol class="tb-next">` + res.map((x, i) => `<li>${PH[x.a.i] ? `<div class="tb-phw"><a class="tb-ph" href="${esc(areaHref(x.a.i))}" data-rank="${i + 1}" tabindex="-1" aria-hidden="true"><img src="${esc(PH[x.a.i][0])}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" width="640" height="360"></a>${crBadge(PH[x.a.i][1])}</div>` : ""}<div class="tb-nh"><a href="${esc(areaHref(x.a.i))}" data-rank="${i + 1}">${esc(x.a.n)}</a><small>${esc([x.a.cn, T.region[REG[x.a.pc]] || ""].filter(Boolean).join(" · "))}</small></div>`
      + `<ul class="tb-why">${x.why.slice(0, 3).map(w => `<li>${esc(w)}</li>`).join("")}</ul>`
      + `<p class="tb-act"><a class="chip" href="${esc(areaHref(x.a.i))}" data-rank="${i + 1}">${esc(T.see)} →</a> `
      + (W.a[x.a.i] ? `<span class="chip on">${esc(T.wished)}</span>` : `<button type="button" class="chip" data-wadd="${esc(x.a.i)}">${esc(T.add_wish)}</button>`) + "</p>"
      + "</li>").join("") + "</ol>";
    box.innerHTML = h;
    const seen = new Set(), li = [];   // ページの下の「写真について」（写真の角の「i」と同じ中身を一覧に）
    (res || []).forEach(x => { const p = PH[x.a.i]; if (p && !seen.has(p[1])) { seen.add(p[1]); li.push(`<li>${p[1]}</li>`); } });
    $("tb-phcr").innerHTML = li.length ? `<section class="ph-credits" aria-labelledby="phcr-h"><h2 id="phcr-h">${esc(PCT.h)}</h2><p>${esc(PCT.note)}</p><ol>${li.join("")}</ol></section>` : "";
    if (!nextSeen && res) { nextSeen = true; sig("next_view", res.length ? (res.length >= 4 ? "4plus" : String(res.length)) : "0"); }
  }

  // ---------- 行きたいリスト ----------
  function areaInput(id) {
    return `<input type="text" id="${id}" list="tb-areas" autocomplete="off" placeholder="${esc(T.area_ph)}" aria-label="${esc(T.area_l)}">`;
  }
  function resolve(v) { const s = String(v || "").trim(); if (!s) return ""; if (BYNAME[s]) return BYNAME[s]; const hit = Object.values(A).filter(a => a.n === s); return hit.length === 1 ? hit[0].i : ""; }
  function drawWish() {
    const box = $("tb-wishb"), up = seasonOf(((nowM + 1) % 12) + 1);
    let h = `<p class="fine">${esc(T.wish_p)}</p><div class="tb-form"><label class="tb-f">${esc(T.area_l)} ${areaInput("tb-wa")}</label>`
      + `<label class="tb-f">${esc(T.season_l)} <select id="tb-ws">` + [...SEAS, "any"].map(s => `<option value="${s}"${s === up ? " selected" : ""}>${esc(T.season[s])}</option>`).join("") + "</select></label>"
      + `<button type="button" class="btn" id="tb-wadd">${esc(T.add)}</button></div><p id="tb-wmsg" class="fine" role="status"></p>`;
    const J = window.JJTrip, st = J ? J.load() : null;
    // 旅に足したエリア：候補リスト（jj_cand_v1 の a.*。2027-01-01 から「＋ 旅に足す」はここへ）と、前の ☆保存（jj_trip_v1 の t:a）
    const cd = rd("jj_cand_v1"), fromCand = ((cd && Array.isArray(cd.items)) ? cd.items : []).map(x => String(x && x.k || "")).filter(k => k.startsWith("a.")).map(k => k.slice(2));
    const saved = [...new Set([...fromCand, ...(st ? Object.values(st.items).filter(x => x.t === "a").map(x => x.a) : [])])].filter(a => A[a] && !W.a[a] && !visited().has(a)).slice(0, 12);
    if (saved.length) h += `<p class="tb-saved">${esc(T.saved)} ` + saved.map(k => `<button type="button" class="chip" data-wadd="${esc(k)}">＋ ${esc(nameOf(k))}</button>`).join(" ") + "</p>";
    const ks = Object.keys(W.a).filter(k => A[k]);
    if (!ks.length) h += `<p class="tb-empty">${esc(T.empty)}</p>`;
    const ci = SEAS.indexOf(seasonOf(nowM));   // 季節が近い順（今の季節 → 次の季節…。「いつでも」は最後）。docs/UX_PRINCIPLES.md 5-2
    for (const s of [...SEAS.slice(ci), ...SEAS.slice(0, ci), "any"]) {
      const xs = ks.filter(k => W.a[k].s === s).sort((a, b) => W.a[b].at - W.a[a].at);
      if (!xs.length) continue;
      h += `<div class="tb-wg${s === up ? " now" : ""}"><h3>${esc(T.season[s])}${s === up ? ` <small>${esc(T.now)}</small>` : ""}</h3>`;
      if (s !== "any") {
        const ft = Object.entries(FEAT).filter(([, ms]) => ms.some(m => SM[s].includes(m))).map(([id]) => `<a href="${esc(C.season + id + ".html")}">${esc(T.feat[id])}</a>`);
        const mo = SM[s].map(m => `<a href="${esc(C.season + MONTHS[m - 1] + ".html")}">${esc(T.months[m - 1])}</a>`);
        h += `<p class="tb-feat fine">${esc(T.mon)}：${[...ft, ...mo].join(" · ")}</p>`;
      }
      h += `<ul class="tb-wl">` + xs.map(k => {
        const ev = calIn(k, s).slice(0, 2);
        return `<li><a href="${esc(areaHref(k))}">${esc(nameOf(k))}</a> <small>${esc(A[k].cn || "")}</small>`
          + `<select data-ws="${esc(k)}" aria-label="${esc(T.season_l)}">` + [...SEAS, "any"].map(v => `<option value="${v}"${v === s ? " selected" : ""}>${esc(T.season[v])}</option>`).join("") + "</select>"
          + `<button type="button" class="chip ghost" data-wrm="${esc(k)}">${esc(T.rm)}</button>`
          + (ev.length ? `<p class="tb-ev"><b>${esc(T.ev)}</b> ${ev.map(e => esc(e[1] + "（" + e[0].map(m => T.months[m - 1]).join(T.sep) + "）")).join(" / ")}${CAL_EN && T.cal_en ? " " + esc(T.cal_en) : ""}</p>` : "") + "</li>";
      }).join("") + "</ul></div>";
    }
    box.innerHTML = h;
  }
  function wishAdd(id, s) {
    if (!A[id]) return false;
    W.a[id] = { s: SEAS.includes(s) ? s : "any", at: Date.now() };
    wr(WK, W); sig("wish_add", W.a[id].s); return true;
  }

  // ---------- 行った地図（都道府県を塗る SVG。地図の形は japan_map.json：国土地理院 地球地図日本） ----------
  function drawMap() {
    const box = $("tb-mapb"), vs = visited(), ws = new Set(Object.keys(W.a).filter(k => A[k]));
    const vp = new Set([...vs].map(k => A[k] && A[k].pc).filter(Boolean)), wp = new Set([...ws].map(k => A[k] && A[k].pc).filter(Boolean));
    let h = `<p class="fine">${esc(T.map_p)}</p>`;
    if (MAP && MAP.prefs) {
      const [w, hh] = MAP.vb, ins = MAP.inset || null;
      h += `<svg class="tb-svg" viewBox="0 0 ${w} ${hh}" role="img" aria-label="${esc(f(T.stat, { p: vp.size, a: vs.size }))}">`
        + (ins ? `<rect x="${ins[0]}" y="${ins[1]}" width="${ins[2]}" height="${ins[3]}" class="tb-ins"/>` : "")
        + MAP.prefs.map(p => `<path d="${p.d}" class="${vp.has(p.c) ? "v" : wp.has(p.c) ? "w" : ""}"/>`).join("")
        + [...ws].filter(k => !vs.has(k)).map(k => `<circle cx="${A[k].x}" cy="${A[k].y}" r="6" class="dw"/>`).join("")
        + [...vs].filter(k => A[k]).map(k => `<circle cx="${A[k].x}" cy="${A[k].y}" r="6" class="dv"><title>${esc(A[k].n)}</title></circle>`).join("") + "</svg>";
    }
    h += `<p class="tb-stat"><b>${esc(f(T.stat, { p: vp.size, a: vs.size }))}</b> <span class="tb-lg"><i class="v"></i>${esc(T.lg_v)} <i class="w"></i>${esc(T.lg_w)}</span></p>`;
    if (!vs.size) h += `<p class="tb-empty">${esc(T.map_none0)} <button type="button" class="chip" data-go="visit">${esc(T.start_v)}</button></p>`;
    box.innerHTML = h;
  }

  // ---------- 行った旅（ひとこと・月・共有アルバムのリンク・送る） ----------
  let pend = [], prefM = "";   // prefM：旅のメモから来たとき、旅の1日目の月（月をまたぐ旅も1日目の月）
  function drawTrips() {
    const box = $("tb-tripsb"), d = new Date(), maxM = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"), defM = prefM && prefM < maxM ? prefM : maxM;
    let h = upcoming() + `<details class="tb-add" id="tb-add"${location.hash === "#visit" || !V.t.length ? " open" : ""}><summary>${esc(T.trip_add)}</summary>`
      + `<p><button type="button" class="chip" id="tb-fromtrip">${esc(T.from_trip)}</button></p>`
      + `<div class="tb-form"><label class="tb-f">${esc(T.areas_l)} ${areaInput("tb-ta")}</label><button type="button" class="chip" id="tb-tadd">${esc(T.add)}</button></div>`
      + `<p class="tb-chips" id="tb-tchips">${pend.map(k => `<span class="chip on">${esc(nameOf(k))} <button type="button" class="tb-x" data-prm="${esc(k)}" aria-label="${esc(T.rm)}">×</button></span>`).join(" ")}</p>`
      + `<label class="tb-f">${esc(T.month_l)} <input type="month" id="tb-tm" value="${defM}" max="${maxM}"></label>`
      + `<label class="tb-f tb-wide">${esc(T.tip_l)} <input type="text" id="tb-tt" maxlength="80" placeholder="${esc(T.tip_ph)}"></label>`
      + `<label class="tb-f tb-wide">${esc(T.album_l)} <input type="url" id="tb-tal" maxlength="300" inputmode="url" placeholder="${esc(T.album_ph)}"></label><p class="fine">${esc(T.album_p)}</p>`
      + `<p><button type="button" class="btn" id="tb-tsave">${esc(T.save)}</button></p><p id="tb-tmsg" class="fine" role="status"></p></details>`;
    const ts = V.t.slice().sort((a, b) => (b.m || "").localeCompare(a.m || "") || b.at - a.at);
    if (!ts.length) h += `<p class="tb-empty">${esc(T.trips_none)}</p>`;
    else h += `<ul class="tb-trips">` + ts.map(t => `<li data-id="${esc(t.id)}"><b>${esc(ym(t.m))}</b> ${t.a.map(k => A[k] ? `<a href="${esc(areaHref(k))}">${esc(nameOf(k))}</a>` : "").filter(Boolean).join(esc(T.sep))}`
      + (t.tip ? `<p class="tb-tip">${esc(t.tip)}</p>` : "")
      + `<p class="tb-act">${t.al ? `<a class="chip" href="${esc(t.al)}" target="_blank" rel="noopener noreferrer nofollow">${esc(T.album)}</a> ` : ""}<button type="button" class="chip" data-tshare="${esc(t.id)}">${esc(T.share)}</button> <button type="button" class="chip ghost" data-tdel="${esc(t.id)}">${esc(T.del)}</button></p></li>`).join("") + "</ul>"
      + `<p class="fine">${esc(T.share_note)}</p>`;
    box.innerHTML = h;
  }
  function upcoming() {   // 旅のメモ（jj_trip_v1）に、まだ終わっていない旅があれば1枚
    const ks = [...tripAreas()]; if (!ks.length) return "";
    let dt = {}; try { dt = rd("jj_trip_dates_v1") || {}; } catch (e) {}
    const d = new Date(), today = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const s0 = /^\d{4}-\d{2}-\d{2}$/.test(dt.s || "") ? dt.s : "", e0 = /^\d{4}-\d{2}-\d{2}$/.test(dt.e || "") ? dt.e : s0;
    if (e0 && e0 < today) return "";   // 終わった旅は「行った旅」へ（旅のメモの「旅帳で行った所に印を付ける」）
    const fd = x => { try { const [y, m, dd] = x.split("-").map(Number); return new Date(y, m - 1, dd).toLocaleDateString(document.documentElement.lang || "ja", { month: "short", day: "numeric" }); } catch (err) { return x; } };
    return `<div class="tb-up"><h3>${esc(T.up_h)}</h3><p><b>${esc(s0 ? fd(s0) + (e0 && e0 !== s0 ? " – " + fd(e0) : "") : T.up_nod)}</b> ${esc(ks.slice(0, 6).map(nameOf).join(T.sep))}${ks.length > 6 ? "…" : ""}</p>`
      + `<p><a class="chip" href="${esc(C.mytrip)}">${esc(T.up_open)} →</a></p></div>`;
  }
  async function shareTrip(t) {
    const names = t.a.map(nameOf).join(T.sep);
    const text = f(T.share_t, { m: ym(t.m), a: names }) + (t.tip ? " " + f(T.share_tip, { t: t.tip }) : "");
    let url = ""; try { url = new URL(areaHref(t.a[0]), location.href).href; } catch (e) {}
    if (navigator.share) { try { await navigator.share({ title: "Jimoto Japan", text, url }); sig("trip_share", "native"); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    const all = text + (url ? " " + url : "");
    try { await navigator.clipboard.writeText(all); } catch (e) { const ta = document.createElement("textarea"); ta.value = all; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e2) {} ta.remove(); }
    sig("trip_share", "copy");
    const li = R.querySelector(`[data-id="${CSS.escape(t.id)}"]`); if (li) { let m = li.querySelector(".tb-msg"); if (!m) { m = document.createElement("p"); m.className = "tb-msg fine"; m.setAttribute("role", "status"); li.appendChild(m); } m.textContent = T.copied; }
  }

  function drawAll() { drawNext(); drawWish(); drawMap(); drawTrips(); }
  R.addEventListener("click", e => {
    const t = e.target;
    const rk = t.closest("a[data-rank]"); if (rk) { sig("next_pick", rk.dataset.rank); return; }
    const go = t.closest("[data-go]");
    if (go) {
      if (go.dataset.go === "visit") { const d = $("tb-add"); if (d) d.open = true; const s = $("visit"); if (s) s.scrollIntoView({ block: "start" }); const i = $("tb-ta"); if (i) i.focus({ preventScroll: true }); }
      else { const s = $("tb-wish"); if (s) s.scrollIntoView({ block: "start" }); const i = $("tb-wa"); if (i) i.focus({ preventScroll: true }); }
      return;
    }
    const wa = t.closest("[data-wadd]"); if (wa) { wishAdd(wa.dataset.wadd, when === "any" ? "any" : when); drawAll(); return; }
    const wrm = t.closest("[data-wrm]"); if (wrm) { delete W.a[wrm.dataset.wrm]; wr(WK, W); drawAll(); return; }
    if (t.closest("#tb-wadd")) {
      const id = resolve($("tb-wa").value), m = $("tb-wmsg");
      if (!id) { m.textContent = T.unknown; return; }
      if (W.a[id]) { m.textContent = T.dup; return; }
      wishAdd(id, $("tb-ws").value); drawAll(); const nb = $("tb-wa"); if (nb) nb.focus(); return;
    }
    if (t.closest("#tb-tadd")) {
      const id = resolve($("tb-ta").value);
      if (!id) { $("tb-tmsg").textContent = T.unknown; return; }
      if (!pend.includes(id) && pend.length < 20) pend.push(id);
      keepForm(() => drawTrips()); const nb = $("tb-ta"); if (nb) { nb.value = ""; nb.focus(); } return;
    }
    const prm = t.closest("[data-prm]"); if (prm) { pend = pend.filter(k => k !== prm.dataset.prm); keepForm(() => drawTrips()); return; }
    if (t.closest("#tb-fromtrip")) {
      const ks = [...tripAreas()];
      if (!ks.length) { $("tb-tmsg").textContent = T.from_trip_none; return; }
      ks.forEach(k => { if (!pend.includes(k) && pend.length < 20) pend.push(k); }); pendFrom = "from-trip";
      keepForm(() => drawTrips()); return;
    }
    if (t.closest("#tb-tsave")) {
      const m = $("tb-tmsg"), alRaw = $("tb-tal").value.trim(), al = alRaw ? okAlbum(alRaw) : "";
      const typed = resolve($("tb-ta").value); if (typed && !pend.includes(typed)) pend.push(typed);
      if (!pend.length) { m.textContent = T.need_area; return; }
      if (alRaw && !al) { m.textContent = T.album_bad; return; }
      const mo = /^\d{4}-\d{2}$/.test($("tb-tm").value) ? $("tb-tm").value : "";
      V.t.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), m: mo, a: pend.slice(), tip: clean($("tb-tt").value, 80), al, at: Date.now() });
      V.t = V.t.slice(-100); wr(VK, V);
      sig("trip_visited", pendFrom); if (al) sig("album_add", "1");
      pend = []; pendFrom = "manual"; prefM = ""; drawAll();
      const mm = $("tb-tmsg"); if (mm) mm.textContent = T.saved_ok;
      const d = $("tb-add"); if (d) d.open = true;
      return;
    }
    const sh = t.closest("[data-tshare]"); if (sh) { const x = V.t.find(y => y.id === sh.dataset.tshare); if (x) shareTrip(x); return; }
    const dl = t.closest("[data-tdel]"); if (dl) { if (!confirm(T.del_q)) return; V.t = V.t.filter(y => y.id !== dl.dataset.tdel); wr(VK, V); drawAll(); return; }
  });
  let pendFrom = "manual";
  function keepForm(fn) {   // 書きかけの月・ひとこと・リンクを消さずに描き直す
    const v = id => { const el = $(id); return el ? el.value : ""; }, keep = { m: v("tb-tm"), t: v("tb-tt"), al: v("tb-tal") };
    fn();
    if (keep.m) $("tb-tm").value = keep.m; $("tb-tt").value = keep.t; $("tb-tal").value = keep.al;
  }
  R.addEventListener("change", e => {
    const t = e.target;
    if (t.id === "tb-when") { when = [...SEAS, "any"].includes(t.value) ? t.value : when; nextSeen = false; drawNext(); const n = $("tb-when"); if (n) n.focus(); return; }
    const ws = t.closest("select[data-ws]"); if (ws && W.a[ws.dataset.ws]) { W.a[ws.dataset.ws].s = SEAS.includes(ws.value) ? ws.value : "any"; wr(WK, W); drawAll(); }
  });
  addEventListener("storage", e => { if (e.key === WK || e.key === VK || e.key === "jj_trip_v1") { W = wishLoad(); V = visitLoad(); drawAll(); } });

  Promise.all([fetch(C.data).then(r => r.json()), fetch(C.map).then(r => (r.ok ? r.json() : null)).catch(() => null)]).then(([D, M]) => {
    MAP = M; REG = D.r || {}; CAL = D.cal || {}; CAL_EN = D.cal_en || 0; PH = D.ph || {};
    for (const r of D.a || []) A[r[0]] = { i: r[0], n: r[1], x: r[2], y: r[3], pc: r[4], k: r[5], cn: r[6], la: r[7], lo: r[8] };
    const cnt = {}; Object.values(A).forEach(a => { cnt[a.n] = (cnt[a.n] || 0) + 1; });
    const dl = document.createElement("datalist"); dl.id = "tb-areas";
    dl.innerHTML = Object.values(A).sort((a, b) => a.n.localeCompare(b.n, LG)).map(a => { const l = cnt[a.n] > 1 ? label(a) : a.n; BYNAME[l] = a.i; if (cnt[a.n] > 1) BYNAME[label(a)] = a.i; return `<option value="${esc(l)}">${esc(a.cn && l === a.n ? a.cn : "")}</option>`; }).join("");
    R.appendChild(dl);
    (D.ski || []).forEach(k => { if (A[k]) A[k].ski = 1; });
    (D.hub || []).forEach(k => { if (A[k]) A[k].hub = 1; });
    let fromMsg = false;
    if (/(^|[?&])from=trip(&|$)/.test(location.search) && !pend.length) {   // 旅のメモの「旅帳で行った所に印を付ける」から：旅のエリアと1日目の月を入れておく（保存は本人が押す）
      const ks = [...tripAreas()];
      let s0 = ""; try { s0 = (rd("jj_trip_dates_v1") || {}).s || ""; } catch (e) {}
      const mo = /^\d{4}-\d{2}/.test(s0) ? s0.slice(0, 7) : "";
      const same = V.t.some(x => (!mo || x.m === mo) && ks.length && ks.every(k => x.a.includes(k)));   // もう同じ旅を記録していれば入れない
      if (ks.length && !same) { pend = ks.slice(0, 20); pendFrom = "from-trip"; prefM = mo; fromMsg = true; }
    }
    drawAll();
    if (fromMsg) { const m = $("tb-tmsg"); if (m) m.textContent = T.from_ok; }
    if (location.hash === "#visit") { const s = $("visit"); if (s) s.scrollIntoView({ block: "start" }); }
  }).catch(() => {   // 通信がないときなど：空のままにせず、理由ともう一度のボタンを
    $("tb-nextb").innerHTML = `<p class="tb-empty">${esc(T.load_err)}</p><p><button type="button" class="btn" id="tb-retry">${esc(T.retry)}</button></p>`;
    const b = $("tb-retry"); if (b) b.addEventListener("click", () => location.reload());
  });
})();
