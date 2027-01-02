// Jimoto Japan：旅のメモの「本当に行けるか」（休みの日・入館の終わり・開く時間を、旅の日付で照らす）と「雨なら」と「出発前の確かめ」。
// 2027-01-01 オーナーの方針（reports/outing_ai_decision_2027-01.md 8章）。scripts/trip_check.py が data/sites/hotel-total/tripcheck.js に写す。手で直すのはこのファイル。
// 事実は tripcheck/<エリア>.json（trip_check.py が、サイトにある見どころ・店の文から、読み取れた決まりだけを出典・確認日・元の文つきで書いたもの）だけ。
// 読み取れないものは「公式で確認」。時間を推し量らない。天気の API は使わない（気象庁の予報のページへのリンクと、本人が押す「雨の予報」だけ）。
// mytrip.js（旅のメモ）の画面に後から書き足す：日ごとの1行（全部行けます／要確認）・直し方のボタン・雨なら・「今日」の出発前のカード。
// 直すときは jj_trip_v1（save.js の JJTrip）と jj_trip_flex_v1 を書き、storage の合図で mytrip.js に読み直してもらう。
// この端末だけ：jj_trip_check_v1 {ok: {項目|日付|種類: 1}（確かめた・予約済み）, sh: {項目: 分}（短くした長さ）, rain: {日付: 1}}。
// 数えるのは件数だけ：trip_check_view/<言語>・trip_check_issue/<種類>・trip_check_fix/<種類>・rain_open/<view>・rain_pick/<種類>・today_decide/<go|shorten|swap>
(() => {
  "use strict";
  const R = document.getElementById("mytrip"), J = window.JJTrip;
  if (!R || !J) return;
  const list = document.getElementById("mt-list");
  if (!list) return;
  const HL = document.documentElement.lang;
  const TX = {
    ja: {
      sum_bad: "旅の日程の確認：{d}日目など {n}か所 要確認", sum_ok: "旅の日程の確認：休みの日の問題は見つかりません",
      need_date: "仮の日付（次の土曜から）で確かめています。旅の1日目を入れると正しく確かめます", kari: "仮", d1: "1日目", check: "確かめる", loading: "確かめています…", offline: "通信がないため、確かめられませんでした",
      all_ok: "この日は全部行けます ✓", issues: "{n}か所 要確認", ok_nodata: "休み・時間の問題は見つかりません（{n}か所は公式で確認）", nodata_all: "休みと時間のデータがありません：公式で確認",
      more: "くわしく（確認日・出典）", less: "閉じる", rain: "☂ 雨なら", src: "出典", off: "公式", ck: "確認 {d}", q: "元の文：", nodata: "休みと時間のデータがありません：公式で確認",
      closed: "{w}は休み：この日は入れません", closed_d: "休みの日（{r}）：この日は入れません", closed_w: "{w}は休みの場合があります（季節・一部）：公式で確認", nth: "第{n}{w}は休み：この日は入れない見込みです",
      hol_open: "{w}は休みですが、祝日は開く見込み：公式で確認", hol_next: "祝日の翌日で、休みの可能性があります：公式で確認", hol_closed: "祝日は休み：この日は入れません",
      ye: "年末年始は休み（日付は公式で確認）", irr: "不定休：行く前に公式で確認", mo: "{a}月〜{b}月は閉まります：この日は入れません", mo_w: "{a}月〜{b}月は閉まる時期（始まりと終わりは年で変わります）：公式で確認", drw: "休みの日の例（{r}）があります：公式で確認",
      le: "入館は{t}まで：この予定（{p}）だと間に合いません", close: "閉まるのは{t}：この予定（{p}）だと間に合いません", open: "開くのは{t}から：この予定（{p}）では早すぎます",
      short: "閉まるのは{t}：所要の目安（約{m}分）より短くなります", var: "（時間は季節・日で変わります：公式で確認）", book: "予約が必要です：予約の有無を確かめてください",
      i_le: "入館は{t}まで", i_hours: "{o}〜{c}", i_ex: "この日は{t}まで開いています", i_exn: "この日は延長あり（時間は公式で確認）", i_h24: "いつでも入れます", i_nc: "休みなし", i_ok: "休みの日ではありません", i_sh: "約{m}分に短くしました", i_booked: "予約済み（この端末の記録）", i_checked: "確かめ済み（この端末の記録）",
      i_ev: "この日は「{t}」（{a}〜{b}）", i_fest: "この日、近くで「{t}」：混み具合の公式の情報はありません", hol: "祝日", lw: "{n}連休の{i}日目",
      fx_move: "{d}日目（{w}）へ移す", fx_time: "時刻を{t}にする", fx_swap: "「{n}」と順番を入れ替える", fx_short: "約{m}分に短くする", fx_booked: "予約済み", fx_checked: "公式で確かめた", fx_none: "この旅の日程では、開いている日がありません", fx_unplan: "日にち未定に戻す",
      done_move: "{d}日目へ移しました", done_time: "時刻を{t}にしました", done_swap: "順番を入れ替えました", done_short: "約{m}分に短くしました", done_ok: "記録しました", undo: "取り消す",
      r_h: "{d}日目が雨なら", r_out: "屋外の予定：{n}", r_noout: "この日の予定は屋内が中心です", r_alt: "近くの屋内の案", r_more: "ほかの案", r_add: "＋ この日に足す", r_added: "「{n}」を{d}日目に足しました",
      r_crowd: "混み具合：公式の情報なし", r_keep: "このまま行く", r_short: "短くする（屋外の所を「行けたら」に）", r_swap: "{d}日目と入れ替える", r_none: "近くに屋内の案が見つかりません（データのあるエリアだけ）",
      r_kept: "予定はそのままです。傘と、濡れてもよい靴を", r_shorted: "屋外の{n}か所を「行けたら」にしました", r_swapped: "{a}日目と{b}日目を入れ替えました", r_close: "閉じる", r_ck: "（{s}）",
      t_tom: "明日（{w}）の予定", t_today: "今日（{w}）の予定", t_go: "このまま行けます ✓", t_chk: "要確認 {n}か所", t_nodata: "問題は見つかりません（{n}か所は公式で確認）",
      t_jma: "天気予報（気象庁・{p}）", t_rain: "☂ 雨の予報", t_rain_on: "☂ 雨の予報（雨の案を表示中）", t_dgo: "このまま行く", t_dshort: "短くする", t_dswap: "ほかの日と入れ替える",
      t_went: "「このまま行く」を記録しました", t_short_none: "短くできる所がありません", t_swap_h: "入れ替える日を選んでください",
    },
    en: {
      sum_bad: "Trip check: {n} to check (from day {d})", sum_ok: "Trip check: no closing-day problems found",
      need_date: "Checked with provisional dates (from next Saturday). Enter your Day 1 for an exact check", kari: "Provisional", d1: "Day 1", check: "Check", loading: "Checking…", offline: "Couldn't check: no connection",
      all_ok: "Everything is open this day ✓", issues: "{n} to check", ok_nodata: "No problems found ({n} not in our data: check official site)", nodata_all: "No opening data: check the official site",
      more: "Details (checked dates & sources)", less: "Close", rain: "☂ If it rains", src: "Source", off: "Official", ck: "Checked {d}", q: "Source text: ", nodata: "No opening data: check the official site",
      closed: "Closed on {w}: you can't get in this day", closed_d: "Closed ({r}): you can't get in this day", closed_w: "Sometimes closed on {w} (seasonal or partly): check the official site", nth: "Closed on the {n} {w} of the month: likely closed this day",
      hol_open: "Usually closed on {w}, but open on public holidays: check the official site", hol_next: "Day after a public holiday: may be closed: check the official site", hol_closed: "Closed on public holidays: you can't get in this day",
      ye: "Closed over New Year (exact dates: official site)", irr: "Irregular closing days: check the official site before you go", mo: "Closed {a}–{b} (months): you can't get in this day", mo_w: "Seasonal closure {a}–{b} (months; start and end vary): check the official site", drw: "Has closed on dates such as {r}: check the official site",
      le: "Last entry {t}: your plan ({p}) is too late", close: "Closes at {t}: your plan ({p}) is too late", open: "Opens at {t}: your plan ({p}) is too early",
      short: "Closes at {t}: less than the usual time needed (about {m} min)", var: " (hours vary by season or day: check the official site)", book: "Booking required: make sure you have one",
      i_le: "Last entry {t}", i_hours: "{o}–{c}", i_ex: "Open until {t} this day", i_exn: "Late opening this day (time: official site)", i_h24: "Open at all hours", i_nc: "No closing days", i_ok: "Not a closing day", i_sh: "Shortened to about {m} min", i_booked: "Booked (saved on this device)", i_checked: "Checked (saved on this device)",
      i_ev: "On this day: \u201c{t}\u201d ({a}–{b})", i_fest: "Nearby this day: \u201c{t}\u201d. No official crowd information", hol: "Public holiday", lw: "Day {i} of a {n}-day holiday weekend",
      fx_move: "Move to day {d} ({w})", fx_time: "Change time to {t}", fx_swap: "Swap order with \u201c{n}\u201d", fx_short: "Shorten to about {m} min", fx_booked: "I've booked", fx_checked: "I checked the official site", fx_none: "It isn't open on any day of this trip", fx_unplan: "Move back to \u201cno day yet\u201d",
      done_move: "Moved to day {d}", done_time: "Time changed to {t}", done_swap: "Order swapped", done_short: "Shortened to about {m} min", done_ok: "Saved", undo: "Undo",
      r_h: "If day {d} is rainy", r_out: "Outdoors: {n}", r_noout: "This day's plan is mostly indoors", r_alt: "Indoor options nearby", r_more: "Other options", r_add: "+ Add to this day", r_added: "Added \u201c{n}\u201d to day {d}",
      r_crowd: "Crowds: no official information", r_keep: "Keep the plan", r_short: "Shorten (make outdoor stops \u201cif there's time\u201d)", r_swap: "Swap with day {d}", r_none: "No indoor options nearby in our data",
      r_kept: "Plan unchanged. Take an umbrella and shoes that can get wet", r_shorted: "Made {n} outdoor stop(s) \u201cif there's time\u201d", r_swapped: "Swapped day {a} and day {b}", r_close: "Close", r_ck: " ({s})",
      t_tom: "Tomorrow ({w})", t_today: "Today ({w})", t_go: "Good to go ✓", t_chk: "{n} to check", t_nodata: "No problems found ({n}: check official site)",
      t_jma: "Weather forecast (JMA, {p})", t_rain: "☂ Rain forecast", t_rain_on: "☂ Rain forecast (showing rain options)", t_dgo: "Go as planned", t_dshort: "Shorten", t_dswap: "Swap with another day",
      t_went: "Noted: going as planned", t_short_none: "Nothing to shorten", t_swap_h: "Choose a day to swap with",
    },
    ko: {
      sum_bad: "여행 일정 확인: {d}일째 등 {n}곳 확인 필요", sum_ok: "여행 일정 확인: 휴무일 문제는 없습니다",
      need_date: "임시 날짜(다음 토요일부터)로 확인했습니다. 여행 1일째를 넣으면 정확히 확인합니다", kari: "임시", d1: "1일째", check: "확인", loading: "확인 중…", offline: "통신이 없어 확인하지 못했습니다",
      all_ok: "이날은 모두 갈 수 있습니다 ✓", issues: "{n}곳 확인 필요", ok_nodata: "휴무·시간 문제는 없습니다({n}곳은 공식 사이트에서 확인)", nodata_all: "휴무와 시간 데이터가 없습니다: 공식 사이트에서 확인",
      more: "자세히(확인일·출처)", less: "닫기", rain: "☂ 비가 오면", src: "출처", off: "공식", ck: "확인 {d}", q: "원문: ", nodata: "휴무와 시간 데이터가 없습니다: 공식 사이트에서 확인",
      closed: "{w} 휴무: 이날은 들어갈 수 없습니다", closed_d: "휴무일({r}): 이날은 들어갈 수 없습니다", closed_w: "{w}에 쉬는 경우가 있습니다(계절·일부): 공식 사이트에서 확인", nth: "매월 제{n} {w} 휴무: 이날은 쉴 가능성이 큽니다",
      hol_open: "{w} 휴무지만 공휴일에는 여는 편: 공식 사이트에서 확인", hol_next: "공휴일 다음 날이라 쉴 수 있습니다: 공식 사이트에서 확인", hol_closed: "공휴일 휴무: 이날은 들어갈 수 없습니다",
      ye: "연말연시 휴무(날짜는 공식 사이트에서 확인)", irr: "비정기 휴무: 가기 전에 공식 사이트에서 확인", mo: "{a}월〜{b}월은 닫습니다: 이날은 들어갈 수 없습니다", mo_w: "{a}월〜{b}월은 닫는 시기(시작과 끝은 해마다 다름): 공식 사이트에서 확인", drw: "휴무 예({r})가 있습니다: 공식 사이트에서 확인",
      le: "입장은 {t}까지: 이 일정({p})으로는 늦습니다", close: "{t}에 닫습니다: 이 일정({p})으로는 늦습니다", open: "{t}부터 엽니다: 이 일정({p})은 너무 이릅니다",
      short: "{t}에 닫습니다: 보통 필요한 시간(약 {m}분)보다 짧아집니다", var: " (시간은 계절·날짜에 따라 다름: 공식 사이트에서 확인)", book: "예약이 필요합니다: 예약했는지 확인하세요",
      i_le: "입장은 {t}까지", i_hours: "{o}〜{c}", i_ex: "이날은 {t}까지 엽니다", i_exn: "이날은 연장 운영(시간은 공식 사이트에서 확인)", i_h24: "언제든 들어갈 수 있습니다", i_nc: "휴무 없음", i_ok: "휴무일이 아닙니다", i_sh: "약 {m}분으로 줄였습니다", i_booked: "예약함(이 기기에 기록)", i_checked: "확인함(이 기기에 기록)",
      i_ev: "이날은 「{t}」({a}〜{b})", i_fest: "이날 근처에서 「{t}」: 혼잡에 관한 공식 정보는 없습니다", hol: "일본 공휴일", lw: "{n}연휴의 {i}일째",
      fx_move: "{d}일째({w})로 옮기기", fx_time: "시각을 {t}로", fx_swap: "「{n}」와 순서 바꾸기", fx_short: "약 {m}분으로 줄이기", fx_booked: "예약했습니다", fx_checked: "공식 사이트에서 확인함", fx_none: "이번 여행 일정에는 여는 날이 없습니다", fx_unplan: "날짜 미정으로 되돌리기",
      done_move: "{d}일째로 옮겼습니다", done_time: "시각을 {t}로 바꿨습니다", done_swap: "순서를 바꿨습니다", done_short: "약 {m}분으로 줄였습니다", done_ok: "기록했습니다", undo: "되돌리기",
      r_h: "{d}일째에 비가 오면", r_out: "야외 일정: {n}", r_noout: "이날 일정은 실내가 중심입니다", r_alt: "근처 실내 후보", r_more: "다른 후보", r_add: "+ 이날에 추가", r_added: "「{n}」을 {d}일째에 추가했습니다",
      r_crowd: "혼잡: 공식 정보 없음", r_keep: "그대로 가기", r_short: "줄이기(야외 장소를 「시간 되면」으로)", r_swap: "{d}일째와 바꾸기", r_none: "근처에 실내 후보가 없습니다(데이터가 있는 지역만)",
      r_kept: "일정은 그대로입니다. 우산과 젖어도 되는 신발을", r_shorted: "야외 {n}곳을 「시간 되면」으로 바꿨습니다", r_swapped: "{a}일째와 {b}일째를 바꿨습니다", r_close: "닫기", r_ck: " ({s})",
      t_tom: "내일({w}) 일정", t_today: "오늘({w}) 일정", t_go: "그대로 갈 수 있습니다 ✓", t_chk: "확인 필요 {n}곳", t_nodata: "문제는 없습니다({n}곳은 공식 사이트에서 확인)",
      t_jma: "일기 예보(일본 기상청·{p})", t_rain: "☂ 비 예보", t_rain_on: "☂ 비 예보(비 오는 날 후보 표시 중)", t_dgo: "그대로 가기", t_dshort: "줄이기", t_dswap: "다른 날과 바꾸기",
      t_went: "「그대로 가기」를 기록했습니다", t_short_none: "줄일 곳이 없습니다", t_swap_h: "바꿀 날을 고르세요",
    },
    "zh-Hant": {
      sum_bad: "行程確認：第{d}天等 {n}處需確認", sum_ok: "行程確認：沒有發現公休日的問題",
      need_date: "先以暫定日期（下週六起）確認。輸入第1天的日期即可準確確認", kari: "暫定", d1: "第1天", check: "確認", loading: "確認中…", offline: "沒有網路，無法確認",
      all_ok: "這天全部都能去 ✓", issues: "{n}處需確認", ok_nodata: "沒有發現公休或時間的問題（{n}處請向官方確認）", nodata_all: "沒有公休與時間的資料：請向官方確認",
      more: "詳細（確認日期・出處）", less: "關閉", rain: "☂ 如果下雨", src: "出處", off: "官方", ck: "確認於 {d}", q: "原文：", nodata: "沒有公休與時間的資料：請向官方確認",
      closed: "{w}公休：這天無法入場", closed_d: "公休日（{r}）：這天無法入場", closed_w: "{w}有時公休（季節・部分設施）：請向官方確認", nth: "每月第{n}個{w}公休：這天很可能公休",
      hol_open: "{w}公休，但國定假日通常開放：請向官方確認", hol_next: "國定假日的隔天，可能公休：請向官方確認", hol_closed: "國定假日公休：這天無法入場",
      ye: "年末年初公休（日期請向官方確認）", irr: "不定期公休：出發前請向官方確認", mo: "{a}月〜{b}月關閉：這天無法入場", mo_w: "{a}月〜{b}月為關閉期間（起訖每年不同）：請向官方確認", drw: "曾有公休的例子（{r}）：請向官方確認",
      le: "入館至{t}：這個安排（{p}）來不及", close: "{t}關閉：這個安排（{p}）來不及", open: "{t}才開放：這個安排（{p}）太早",
      short: "{t}關閉：比一般所需時間（約{m}分鐘）短", var: "（時間依季節・日期而異：請向官方確認）", book: "需要預約：請確認是否已預約",
      i_le: "入館至{t}", i_hours: "{o}〜{c}", i_ex: "這天開放到{t}", i_exn: "這天延長開放（時間請向官方確認）", i_h24: "隨時可以進入", i_nc: "全年無休", i_ok: "不是公休日", i_sh: "已縮短為約{m}分鐘", i_booked: "已預約（記錄在此裝置）", i_checked: "已確認（記錄在此裝置）",
      i_ev: "這天有「{t}」（{a}〜{b}）", i_fest: "這天附近有「{t}」：沒有官方的擁擠資訊", hol: "日本國定假日", lw: "{n}連休的第{i}天",
      fx_move: "移到第{d}天（{w}）", fx_time: "時間改為{t}", fx_swap: "和「{n}」調換順序", fx_short: "縮短為約{m}分鐘", fx_booked: "已預約", fx_checked: "已向官方確認", fx_none: "這趟行程的日期中，沒有開放的日子", fx_unplan: "改回日期未定",
      done_move: "已移到第{d}天", done_time: "時間已改為{t}", done_swap: "已調換順序", done_short: "已縮短為約{m}分鐘", done_ok: "已記錄", undo: "復原",
      r_h: "如果第{d}天下雨", r_out: "戶外行程：{n}", r_noout: "這天的行程以室內為主", r_alt: "附近的室內選擇", r_more: "其他選擇", r_add: "＋ 加到這天", r_added: "已把「{n}」加到第{d}天",
      r_crowd: "擁擠程度：沒有官方資訊", r_keep: "照原計畫", r_short: "縮短（戶外的地方改為「有空再去」）", r_swap: "和第{d}天調換", r_none: "附近沒有室內的選擇（僅限有資料的地區）",
      r_kept: "行程不變。請帶雨傘與不怕濕的鞋", r_shorted: "已把戶外{n}處改為「有空再去」", r_swapped: "已調換第{a}天與第{b}天", r_close: "關閉", r_ck: "（{s}）",
      t_tom: "明天（{w}）的行程", t_today: "今天（{w}）的行程", t_go: "可以照計畫去 ✓", t_chk: "需確認 {n}處", t_nodata: "沒有發現問題（{n}處請向官方確認）",
      t_jma: "天氣預報（日本氣象廳・{p}）", t_rain: "☂ 預報下雨", t_rain_on: "☂ 預報下雨（顯示雨天選擇）", t_dgo: "照計畫去", t_dshort: "縮短", t_dswap: "和其他天調換",
      t_went: "已記錄「照計畫去」", t_short_none: "沒有可以縮短的地方", t_swap_h: "請選擇要調換的日子",
    },
    "zh-Hans": {
      sum_bad: "行程确认：第{d}天等 {n}处需确认", sum_ok: "行程确认：没有发现休息日的问题",
      need_date: "先以暂定日期（下周六起）确认。输入第1天的日期即可准确确认", kari: "暂定", d1: "第1天", check: "确认", loading: "确认中…", offline: "没有网络，无法确认",
      all_ok: "这天全部都能去 ✓", issues: "{n}处需确认", ok_nodata: "没有发现休息或时间的问题（{n}处请向官方确认）", nodata_all: "没有休息与时间的资料：请向官方确认",
      more: "详细（确认日期・出处）", less: "关闭", rain: "☂ 如果下雨", src: "出处", off: "官方", ck: "确认于 {d}", q: "原文：", nodata: "没有休息与时间的资料：请向官方确认",
      closed: "{w}休息：这天无法入场", closed_d: "休息日（{r}）：这天无法入场", closed_w: "{w}有时休息（季节・部分设施）：请向官方确认", nth: "每月第{n}个{w}休息：这天很可能休息",
      hol_open: "{w}休息，但法定假日通常开放：请向官方确认", hol_next: "法定假日的次日，可能休息：请向官方确认", hol_closed: "法定假日休息：这天无法入场",
      ye: "年末年初休息（日期请向官方确认）", irr: "不定期休息：出发前请向官方确认", mo: "{a}月〜{b}月关闭：这天无法入场", mo_w: "{a}月〜{b}月为关闭期间（起止每年不同）：请向官方确认", drw: "曾有休息的例子（{r}）：请向官方确认",
      le: "入馆至{t}：这个安排（{p}）来不及", close: "{t}关闭：这个安排（{p}）来不及", open: "{t}才开放：这个安排（{p}）太早",
      short: "{t}关闭：比一般所需时间（约{m}分钟）短", var: "（时间因季节・日期而异：请向官方确认）", book: "需要预约：请确认是否已预约",
      i_le: "入馆至{t}", i_hours: "{o}〜{c}", i_ex: "这天开放到{t}", i_exn: "这天延长开放（时间请向官方确认）", i_h24: "随时可以进入", i_nc: "全年无休", i_ok: "不是休息日", i_sh: "已缩短为约{m}分钟", i_booked: "已预约（记录在此设备）", i_checked: "已确认（记录在此设备）",
      i_ev: "这天有「{t}」（{a}〜{b}）", i_fest: "这天附近有「{t}」：没有官方的拥挤信息", hol: "日本法定假日", lw: "{n}连休的第{i}天",
      fx_move: "移到第{d}天（{w}）", fx_time: "时间改为{t}", fx_swap: "和「{n}」调换顺序", fx_short: "缩短为约{m}分钟", fx_booked: "已预约", fx_checked: "已向官方确认", fx_none: "这趟行程的日期中，没有开放的日子", fx_unplan: "改回日期未定",
      done_move: "已移到第{d}天", done_time: "时间已改为{t}", done_swap: "已调换顺序", done_short: "已缩短为约{m}分钟", done_ok: "已记录", undo: "撤销",
      r_h: "如果第{d}天下雨", r_out: "户外行程：{n}", r_noout: "这天的行程以室内为主", r_alt: "附近的室内选择", r_more: "其他选择", r_add: "＋ 加到这天", r_added: "已把「{n}」加到第{d}天",
      r_crowd: "拥挤程度：没有官方信息", r_keep: "照原计划", r_short: "缩短（户外的地方改为「有空再去」）", r_swap: "和第{d}天调换", r_none: "附近没有室内的选择（仅限有资料的地区）",
      r_kept: "行程不变。请带雨伞与不怕湿的鞋", r_shorted: "已把户外{n}处改为「有空再去」", r_swapped: "已调换第{a}天与第{b}天", r_close: "关闭", r_ck: "（{s}）",
      t_tom: "明天（{w}）的行程", t_today: "今天（{w}）的行程", t_go: "可以照计划去 ✓", t_chk: "需确认 {n}处", t_nodata: "没有发现问题（{n}处请向官方确认）",
      t_jma: "天气预报（日本气象厅・{p}）", t_rain: "☂ 预报下雨", t_rain_on: "☂ 预报下雨（显示雨天选择）", t_dgo: "照计划去", t_dshort: "缩短", t_dswap: "和其他天调换",
      t_went: "已记录「照计划去」", t_short_none: "没有可以缩短的地方", t_swap_h: "请选择要调换的日子",
    },
  };
  const WDN = { ja: "日月火水木金土".split("").map(x => x + "曜"), en: ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"],
    ko: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"], "zh-Hant": ["週日", "週一", "週二", "週三", "週四", "週五", "週六"], "zh-Hans": ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] };
  const ORD = { ja: n => n.join("・"), en: n => n.map(x => ["", "1st", "2nd", "3rd", "4th", "5th"][x]).join(" & "), ko: n => n.join("·"), "zh-Hant": n => n.join("・"), "zh-Hans": n => n.join("・") };
  const LG = TX[HL] ? HL : (J.JA ? "ja" : "en");
  const T = TX[LG];
  const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (m, k) => (k in o ? o[k] : m));
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const track = (k, v) => J.track(k, v);

  // ---------- 日付 ----------
  const iso = dt => dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  const parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addD = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
  const start = () => { try { const s = (JSON.parse(localStorage.getItem("jj_trip_dates_v1")) || {}).s || ""; return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; } catch (e) { return ""; } };
  // 日付が未入力のときは、止めずに仮の1日目（次の土曜）で確かめ、「仮」と日付を入れる欄を出す（docs/UX_PRINCIPLES.md 6章）
  const provisional = () => { const n = new Date(), t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1); return iso(addD(t, (6 - t.getDay() + 7) % 7)); };
  const startP = () => start() || provisional();
  const dateOf = d => (d >= 1 ? addD(parse(startP()), d - 1) : null);
  const wd = dt => { try { return dt.toLocaleDateString(HL, { month: "numeric", day: "numeric", weekday: "short" }); } catch (e) { return iso(dt); } };
  // 日本の祝日（国民の祝日に関する法律：固定の日・ハッピーマンデー・春分と秋分の近似式・振替休日・国民の休日）
  const HOLC = {};
  function hols(y) {
    if (HOLC[y]) return HOLC[y];
    const s = new Set(), add = (m, d) => s.add(iso(new Date(y, m - 1, d)));
    [[1, 1], [2, 11], [2, 23], [4, 29], [5, 3], [5, 4], [5, 5], [8, 11], [11, 3], [11, 23]].forEach(([m, d]) => add(m, d));
    const nthMon = (m, n) => { const d1 = new Date(y, m - 1, 1).getDay(); return 1 + ((8 - d1) % 7) + (n - 1) * 7; };
    add(1, nthMon(1, 2)); add(7, nthMon(7, 3)); add(9, nthMon(9, 3)); add(10, nthMon(10, 2));
    const k = y - 1980, q = Math.floor(k / 4);
    add(3, Math.floor(20.8431 + 0.242194 * k - q)); add(9, Math.floor(23.2488 + 0.242194 * k - q));
    for (const h of [...s].sort()) { if (parse(h).getDay() === 0) { let n = addD(parse(h), 1); while (s.has(iso(n))) n = addD(n, 1); s.add(iso(n)); } }   // 振替休日
    for (let dt = new Date(y, 0, 2); dt.getFullYear() === y; dt = addD(dt, 1)) { if (dt.getDay() !== 0 && !s.has(iso(dt)) && s.has(iso(addD(dt, -1))) && s.has(iso(addD(dt, 1)))) s.add(iso(dt)); }   // 国民の休日
    return (HOLC[y] = s);
  }
  const isHol = dt => hols(dt.getFullYear()).has(iso(dt));
  const off = dt => dt.getDay() === 0 || dt.getDay() === 6 || isHol(dt);
  function longWeekend(dt) {   // 土日と祝日が3日以上続く連休の何日目か
    if (!off(dt)) return null;
    let a = dt, b = dt;
    while (off(addD(a, -1))) a = addD(a, -1);
    while (off(addD(b, 1))) b = addD(b, 1);
    const n = Math.round((b - a) / 864e5) + 1;
    return n >= 3 ? { n, i: Math.round((dt - a) / 864e5) + 1 } : null;
  }
  const md = dt => String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(dt.getDate()).padStart(2, "0");
  const inMd = (x, a, b) => (a <= b ? x >= a && x <= b : x >= a || x <= b);
  const inMo = (m, a, b) => (a <= b ? m >= a && m <= b : m >= a || m <= b);
  const hm = t => String(t || "").replace(/^0(\d)/, "$1");
  const toMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const fromMin = n => String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  const mdTxt = s => { const [m, d] = s.split("-").map(Number); return LG === "en" ? `${d} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]}` : `${m}/${d}`; };
  const rangeTxt = r => (r[0] === r[1] ? mdTxt(r[0]) : mdTxt(r[0]) + "–" + mdTxt(r[1])) + (r[2] ? " " + r[2] : "");

  // ---------- この端末の記録 ----------
  const CK = "jj_trip_check_v1";
  const ckLoad = () => { let v = null; try { v = JSON.parse(localStorage.getItem(CK)); } catch (e) {} v = v && typeof v === "object" ? v : {}; return { ok: v.ok || {}, sh: v.sh || {}, rain: v.rain || {} }; };
  let ck = ckLoad();
  const ckSave = () => { try { localStorage.setItem(CK, JSON.stringify(ck)); } catch (e) {} };
  const FK = "jj_trip_flex_v1";
  const fxLoad = () => { let v = null; try { v = JSON.parse(localStorage.getItem(FK)); } catch (e) {} v = v && typeof v === "object" ? v : {}; return { c: v.c || {}, tm: v.tm || {}, fr: Array.isArray(v.fr) ? v.fr : [] }; };

  // ---------- 事実（tripcheck/<エリア>.json） ----------
  const DATA = {}, WAIT = {};
  const MEM = "jj_tc_cache_v1";   // 電波の弱い所でも前に読んだエリアは確かめられるように、最後に読んだ6エリアまでをこの端末に
  function memGet(a) { try { return ((JSON.parse(localStorage.getItem(MEM)) || {})[a]) || null; } catch (e) { return null; } }
  function memPut(a, v) { try { const o = JSON.parse(localStorage.getItem(MEM)) || {}; delete o[a]; o[a] = v; const ks = Object.keys(o); while (ks.length > 6) delete o[ks.shift()]; localStorage.setItem(MEM, JSON.stringify(o)); } catch (e) {} }
  function need(a) {
    if (!a || DATA[a] !== undefined || WAIT[a]) return WAIT[a] || Promise.resolve();
    return (WAIT[a] = fetch(J.ROOT + "tripcheck/" + a + ".json").then(r => (r.ok ? r.json() : r.status === 404 ? { i: {} } : Promise.reject(new Error("http")))).then(v => { DATA[a] = v; if (v && v.i && Object.keys(v.i).length) memPut(a, v); })
      .catch(() => { const m = memGet(a); DATA[a] = m || null; }).then(() => { WAIT[a] = null; schedule(); }));
  }
  const rowOf = x => { const D = DATA[x.a]; return D && D.i ? D.i[x.k] || null : undefined; };   // undefined：まだ読んでいない・null：データなし
  const nm = (o, fb) => (o && (o[LG] || o.en || o.ja)) || fb || "";

  // ---------- 1か所を1日で照らす ----------
  // 返すもの {st: "ng"|"warn"|"ok"|"nodata"|"wait"|"skip", is: [{lv, ty, tx}], info: [文], row}
  function evaluate(x, d, opt) {
    opt = opt || {};
    if (x.t === "a" || x.t === "x") return { st: "skip", is: [], info: [] };
    const dt = dateOf(d);
    if (!dt) return { st: "skip", is: [], info: [] };
    const r = rowOf(x);
    if (r === undefined) return DATA[x.a] === null ? { st: "nodata", is: [], info: [], off: true } : { st: "wait", is: [], info: [] };
    const out = { st: "ok", is: [], info: [], row: r };
    if (!r) { out.st = "nodata"; return out; }
    const dow = dt.getDay(), W = WDN[LG] || WDN.en, hol = isHol(dt), fx = opt.fx || fxLoad();
    const okKey = ty => x.k + "|" + iso(dt) + "|" + ty;
    const push = (lv, ty, tx) => { if (ck.ok[okKey(ty)] || (ty === "book" && ck.ok[x.k + "|book"])) { out.info.push(ty === "book" ? T.i_booked : T.i_checked); return; } out.is.push({ lv, ty, tx }); };
    const rules = ["cl", "clw", "nth", "hol", "dr", "drw", "ye", "irr", "mo", "o", "c", "le", "ex", "exn", "h24", "nc", "bk"].some(k => r[k] !== undefined);
    if (!rules) { out.st = "nodata"; return out; }
    // 休みの日
    let closedDay = false;
    if ((r.cl || []).includes(dow)) {
      if (hol && (r.hol === "open" || r.hol === "next")) push("warn", "hol", f(T.hol_open, { w: W[dow] }));
      else { push("ng", "closed", f(T.closed, { w: W[dow] })); closedDay = true; }
    } else if ((r.clw || []).includes(dow)) push("warn", "closed_w", f(T.closed_w, { w: W[dow] }));
    if (!closedDay && r.hol === "next" && !hol && r.cl) {   // 休みの曜日が祝日だったので、その次の平日が休み
      let p = addD(dt, -1), seen = false;
      while (isHol(p) || p.getDay() === 0) { if (isHol(p) && r.cl.includes(p.getDay())) seen = true; p = addD(p, -1); }
      if (seen) push("warn", "hol_next", T.hol_next);
    }
    if (!closedDay && r.hol === "closed" && hol) { push("ng", "hol_closed", T.hol_closed); closedDay = true; }
    for (const [ns, w] of r.nth || []) if (w === dow && ns.includes(Math.floor((dt.getDate() - 1) / 7) + 1)) push("warn", "nth", f(T.nth, { n: ORD[LG](ns), w: W[dow] }));
    const m = md(dt), y = dt.getFullYear();
    for (const rg of r.dr || []) if ((!rg[2] || rg[2] === y || (rg[0] > rg[1] && rg[2] === y - 1 && m <= rg[1])) && inMd(m, rg[0], rg[1])) { push("ng", "closed_d", f(T.closed_d, { r: rangeTxt(rg) })); closedDay = true; break; }
    for (const rg of r.drw || []) if ((!rg[2] || rg[2] === y) && inMd(m, rg[0], rg[1])) { push("warn", "drw", f(T.drw, { r: rangeTxt(rg) })); break; }
    if (r.ye && inMd(m, "12-28", "01-04") && !closedDay) push("warn", "ye", T.ye);
    for (const [a, b, edge] of r.mo || []) {
      const mo = dt.getMonth() + 1;
      if (inMo(mo, a, b)) { if (edge && (mo === a || mo === b)) push("warn", "mo", f(T.mo_w, { a, b })); else { push("ng", "mo", f(T.mo, { a, b })); closedDay = true; } }
    }
    if (r.irr) push("warn", "irr", T.irr);
    if (r.bk) push("warn", "book", T.book);
    // 時間
    const cEnd = (r.ex && r.ex[dow]) || r.c || "", var_ = r.var ? T.var : "";
    const mins = ck.sh[x.k] || r.m || 0;
    const p = fx.c[x.k] === "m" && fx.tm[x.k] ? fx.tm[x.k] : (opt.time || "");
    if (p && !closedDay && !r.h24) {
      const lv = r.var ? "warn" : "ng";
      if (r.le && toMin(p) > toMin(r.le)) push(lv, "le", f(T.le, { t: r.le, p }) + var_);
      else if (!r.le && cEnd && toMin(p) >= toMin(cEnd)) push(lv, "close", f(T.close, { t: cEnd, p }) + var_);
      else if (r.o && toMin(p) < toMin(r.o)) push("warn", "open", f(T.open, { t: hm(r.o), p }) + var_);
      else if (cEnd && mins && toMin(p) + mins > toMin(cEnd)) push("warn", "short", f(T.short, { t: cEnd, m: mins }) + var_);
    }
    // 良い知らせ・参考
    if (!closedDay) {
      if (r.ex && r.ex[dow]) out.info.push(f(T.i_ex, { t: r.ex[dow] }));
      else if ((r.exn || []).includes(dow)) out.info.push(T.i_exn);
      if (r.h24) out.info.push(T.i_h24);
      else {
        if (r.o && r.c) out.info.push(f(T.i_hours, { o: hm(r.o), c: hm(cEnd || r.c) }) + (r.var ? var_ : ""));
        if (r.le) out.info.push(f(T.i_le, { t: r.le }));
      }
      if (r.nc) out.info.push(T.i_nc);
      else if ((r.cl || r.nth || r.dr) && !out.is.length) out.info.push(T.i_ok);
      if (ck.sh[x.k]) out.info.push(f(T.i_sh, { m: ck.sh[x.k] }));
    }
    const ev = ((DATA[x.a] || {}).ev || []).filter(e => e[4] === "exhibition" && evOn(e, dt) && venueMatch(e, r));
    ev.slice(0, 1).forEach(e => out.info.push(f(T.i_ev, { t: nm(e[2]), a: evDay(e[0]), b: evDay(e[1]) })));
    out.st = out.is.some(i => i.lv === "ng") ? "ng" : out.is.length ? "warn" : "ok";
    if (out.st === "ok" && !r.cl && !r.nc && !r.h24 && !r.dr && !r.nth && !r.mo && !r.ye && !r.irr && !r.o && !r.le) out.st = "nodata";   // 休みの日も時間も分からない
    return out;
  }
  const evDay = s => (s.startsWith("*-") ? mdTxt(s.slice(2)) : mdTxt(s.slice(5)));
  function evOn(e, dt) {
    const s = iso(dt);
    if (String(e[0]).startsWith("*-")) return inMd(s.slice(5), e[0].slice(2), e[1].slice(2));
    return s >= e[0] && s <= e[1];
  }
  function venueMatch(e, r) {
    const v = ((e[5] || {}).ja || ""), n = ((r.n || {}).ja || "");
    return !!(v && n && (v.includes(n.slice(0, 6)) || n.includes(v.slice(0, 6))));
  }

  // ---------- 1日を照らす ----------
  function items(d) { const st = J.load(); return Object.values(st.items).filter(x => x.d === d).sort((a, b) => a.o - b.o || a.at - b.at); }
  function dayCheck(d) {
    const xs = items(d), fx = fxLoad(), rows = xs.map(x => ({ x, e: evaluate(x, d, { fx }) })).filter(r => r.e.st !== "skip");
    rows.forEach(r => need(r.x.a));
    const wait = rows.some(r => r.e.st === "wait"), offl = rows.length && rows.every(r => r.e.off);
    return { d, rows, wait, offl, ng: rows.filter(r => r.e.st === "ng").length, warn: rows.filter(r => r.e.st === "warn").length, nod: rows.filter(r => r.e.st === "nodata").length };
  }

  // ---------- 直し方 ----------
  function fixes(x, d, e) {
    const out = [], st = J.load(), days = st.days, fx = fxLoad();
    const tys = e.is.map(i => i.ty), dateTy = tys.some(t => ["closed", "closed_d", "hol_closed", "mo", "nth", "hol", "hol_next", "closed_w", "drw", "ye", "irr"].includes(t));
    const timeTy = tys.some(t => ["le", "close", "open", "short"].includes(t));
    if (dateTy || timeTy) {   // ほかの日へ：その日に休みでなく、同じ時刻でも間に合う日
      const cand = [];
      for (let e2 = 1; e2 <= days; e2++) { if (e2 === d) continue; const r2 = evaluate(x, e2, { fx }); if (r2.st === "ok" || (r2.st === "nodata" && !dateTy)) cand.push(e2); }
      cand.sort((a, b) => Math.abs(a - d) - Math.abs(b - d)).slice(0, 2).forEach(e2 => out.push({ ty: "move", d: e2, tx: f(T.fx_move, { d: e2, w: wd(dateOf(e2)) }) }));
      if (!cand.length && dateTy && tys.some(t => ["closed", "closed_d", "hol_closed", "mo"].includes(t))) out.push({ ty: "unplan", tx: T.fx_unplan, note: T.fx_none });
    }
    const r = e.row || {};
    if (timeTy) {
      const dt = dateOf(d), dow = dt.getDay(), cEnd = (r.ex && r.ex[dow]) || r.c, mins = ck.sh[x.k] || r.m || 60;
      let t = null;
      if (tys.includes("open") && r.o) t = toMin(r.o);
      else { const last = r.le ? toMin(r.le) : cEnd ? toMin(cEnd) - 30 : null; if (last != null) t = Math.min(last, cEnd ? toMin(cEnd) - Math.min(mins, 120) : last); t = t != null ? Math.floor(t / 15) * 15 : null; if (t != null && r.o && t < toMin(r.o)) t = toMin(r.o); }
      const cur = fx.tm[x.k];
      if (t != null && fromMin(t) !== cur) {
        // 順番を入れ替える：同じ日の、時刻の決まった前の所と入れ替えて両方間に合うなら
        const ys = items(d).filter(y => y.k !== x.k && fx.c[y.k] === "m" && fx.tm[y.k] && toMin(fx.tm[y.k]) < toMin(cur || "23:59"));
        let sw = null;
        for (const y of ys.reverse()) {
          const fx2 = { c: fx.c, tm: Object.assign({}, fx.tm, { [x.k]: fx.tm[y.k], [y.k]: cur }) };
          if (evaluate(x, d, { fx: fx2 }).st !== "ng" && evaluate(x, d, { fx: fx2 }).is.length === 0 && evaluate(y, d, { fx: fx2 }).st !== "ng") { sw = y; break; }
        }
        if (sw) out.push({ ty: "swap", k2: sw.k, tx: f(T.fx_swap, { n: sw.n }) });
        out.push({ ty: "time", t: fromMin(t), tx: f(T.fx_time, { t: fromMin(t) }) });
      }
      if (tys.includes("short") && cEnd && cur) { const mm = Math.max(15, Math.floor((toMin(cEnd) - toMin(cur)) / 15) * 15); if (mm < mins) out.push({ ty: "short", m: mm, tx: f(T.fx_short, { m: mm }) }); }
    }
    if (tys.includes("book")) out.push({ ty: "booked", tx: T.fx_booked });
    const soft = e.is.filter(i => i.lv === "warn" && !["book", "short", "open"].includes(i.ty));
    if (soft.length && !e.is.some(i => i.lv === "ng")) out.push({ ty: "checked", tys: soft.map(i => i.ty), tx: T.fx_checked });
    return out;
  }
  let lastUndo = null;
  function snapshot() { return { t: localStorage.getItem("jj_trip_v1"), f: localStorage.getItem(FK), c: localStorage.getItem(CK) }; }
  function restore(s) {
    const set = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };
    set("jj_trip_v1", s.t); set(FK, s.f); set(CK, s.c); ck = ckLoad(); reload();
  }
  function reload() {   // mytrip.js に読み直してもらう（storage の合図。mytrip.js は jj_trip_v1 と jj_trip_flex_v1 の合図で読み直して描き直す）
    for (const key of ["jj_trip_v1", FK]) { try { window.dispatchEvent(new StorageEvent("storage", { key })); } catch (e) { const ev = document.createEvent("Event"); ev.initEvent("storage", false, false); ev.key = key; window.dispatchEvent(ev); } }
    schedule();
  }
  let flash = null;   // 描き直しのあとに出す「〜しました（取り消す）」。12秒で消える（取り消しもそのあいだだけ）
  function setFlash(o) { flash = o; setTimeout(() => { if (flash === o) { flash = null; lastUndo = null; schedule(); } }, 12000); return o; }
  function applyFix(k, d, fxo) {
    const snap = snapshot(), st = J.load(), x = st.items[k]; if (!x) return;
    const fx = fxLoad();
    let msg = "";
    if (fxo.ty === "move") { x.d = fxo.d; x.o = Object.values(st.items).filter(y => y.d === fxo.d).length + 1; J.store(st); msg = f(T.done_move, { d: fxo.d }); }
    else if (fxo.ty === "unplan") { x.d = 0; J.store(st); msg = T.done_ok; }
    else if (fxo.ty === "time") { fx.c[k] = "m"; fx.tm[k] = fxo.t; localStorage.setItem(FK, JSON.stringify(fx)); msg = f(T.done_time, { t: fxo.t }); }
    else if (fxo.ty === "swap") {
      const y = st.items[fxo.k2]; if (!y) return;
      const a = fx.tm[k], b = fx.tm[fxo.k2]; fx.tm[k] = b; fx.tm[fxo.k2] = a; [x.o, y.o] = [y.o, x.o];
      J.store(st); localStorage.setItem(FK, JSON.stringify(fx)); msg = T.done_swap;
    } else if (fxo.ty === "short") { ck.sh[k] = fxo.m; ckSave(); msg = f(T.done_short, { m: fxo.m }); }
    else if (fxo.ty === "booked") { ck.ok[k + "|book"] = 1; ckSave(); msg = T.done_ok; }
    else if (fxo.ty === "checked") { const dt = iso(dateOf(d)); (fxo.tys || []).forEach(t => { ck.ok[k + "|" + dt + "|" + t] = 1; }); ckSave(); msg = T.done_ok; }
    track("trip_check_fix", fxo.ty);
    lastUndo = snap; setFlash({ msg, d: fxo.ty === "move" ? fxo.d : d });
    reload();
  }

  // ---------- 描く ----------
  const srcHtml = (r) => {
    if (!r) return "";
    const q = (r.q || {})[LG === "ja" ? "ja" : "en"] || [];
    const parts = [];
    if (r.d) parts.push(esc(f(T.ck, { d: r.d })));
    if (r.s) parts.push(`<a href="${esc(r.s)}" target="_blank" rel="noopener nofollow">${esc(T.src)}</a>`);
    if (r.u) parts.push(`<a href="${esc(r.u)}" target="_blank" rel="noopener nofollow">${esc(T.off)}</a>`);
    return (q.length ? `<span class="tc-q"${LG === "ja" || LG === "en" ? "" : ' lang="en"'}>${esc(T.q)}${q.map(s => "「" + esc(s) + "」").join(" ")}</span> ` : "") + (parts.length ? `<span class="tc-meta">${parts.join(" · ")}</span>` : "");
  };
  const offLink = (x, r) => { const u = (r && (r.u || r.s)) || ""; return u ? ` <a class="tc-off" href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(T.off)} ↗</a>` : ""; };
  function itemHtml(x, d, e, open) {
    const lvCls = e.st === "ng" ? "ng" : e.st === "warn" ? "warn" : e.st === "nodata" ? "nd" : "ok";
    let h = `<li class="tc-it tc-${lvCls}" data-k="${esc(x.k)}"><p class="tc-nm"><b>${esc(x.n)}</b></p>`;
    if (e.is.length) h += `<ul class="tc-is">` + e.is.map(i => `<li class="tc-${i.lv}">${esc(i.tx)}</li>`).join("") + `</ul>`;
    if (e.st === "nodata") h += `<p class="tc-nd">${esc(T.nodata)}${offLink(x, e.row)}</p>`;
    if (e.is.length) {
      const fs = fixes(x, d, e);
      if (fs.length) h += `<p class="tc-fx">` + fs.map((z, i) => z.note ? `<span class="fine">${esc(z.note)}</span> <button type="button" class="chip" data-tc="fix" data-i="${i}">${esc(z.tx)}</button>` : `<button type="button" class="${i === 0 ? "btn" : "chip"}" data-tc="fix" data-i="${i}">${esc(z.tx)}</button>`).join(" ") + `</p>`;
    }
    if (e.info.length && (open || !e.is.length)) h += `<p class="tc-info">${e.info.map(esc).join(" · ")}</p>`;
    if (e.row) h += `<p class="tc-src fine">${srcHtml(e.row)}</p>`;
    return h + "</li>";
  }
  function dayTags(dt) {
    const tg = [];
    if (isHol(dt)) tg.push(T.hol);
    const lw = longWeekend(dt); if (lw) tg.push(f(T.lw, lw));
    return tg;
  }
  function festHtml(d) {
    const dt = dateOf(d); if (!dt) return "";
    const seen = new Set(), out = [];
    for (const x of items(d)) { const D = DATA[x.a]; if (!D || seen.has(x.a)) continue; seen.add(x.a); for (const e of D.ev || []) if (e[4] === "festival" && evOn(e, dt)) out.push(`<li>${esc(f(T.i_fest, { t: nm(e[2]) }))} <a href="${esc(e[3])}" target="_blank" rel="noopener nofollow">${esc(T.off)} ↗</a></li>`); }
    return out.length ? `<ul class="tc-fest">${out.slice(0, 2).join("")}</ul>` : "";
  }
  const openDays = new Set(), rainDays = new Set();
  function statusHtml(d, opt) {
    opt = opt || {};
    const xs = items(d);
    if (!xs.length) return "";
    const c = dayCheck(d);
    if (!c.rows.length) return "";
    const dt = dateOf(d), tags = dayTags(dt);
    let line, cls;
    if (c.wait) { line = T.loading; cls = "wait"; }
    else if (c.offl) { line = T.offline; cls = "nd"; }
    else if (c.ng + c.warn) { line = f(T.issues, { n: c.ng + c.warn }); cls = c.ng ? "ng" : "warn"; }
    else if (c.nod === c.rows.length) { line = T.nodata_all; cls = "nd"; }
    else if (c.nod) { line = f(T.ok_nodata, { n: c.nod }); cls = "ok"; }
    else { line = T.all_ok; cls = "ok"; }
    if (!c.wait && !opt.quiet) { if (!seenView) { seenView = true; track("trip_check_view", LG); } c.rows.forEach(r => r.e.is.forEach(i => { if (!seenIss.has(i.ty)) { seenIss.add(i.ty); track("trip_check_issue", i.ty); } })); }
    const open = openDays.has(d);
    const bad = c.rows.filter(r => r.e.is.length), rest = c.rows.filter(r => !r.e.is.length);
    let h = `<div class="tc-day tc-${cls}" data-day="${d}"><p class="tc-head"><button type="button" class="tc-line" data-tc="tog" aria-expanded="${open}">${esc(line)}</button>`
      + `<span class="tc-date">${esc(wd(dt))}${tags.length ? " · " + tags.map(esc).join(" · ") : ""}</span>`
      + (opt.norain ? "" : `<button type="button" class="chip tc-rainb noprint" data-tc="rain" aria-expanded="${rainDays.has(d)}">${esc(T.rain)}</button>`) + `</p>`;
    if (!c.wait && bad.length) h += `<ul class="tc-list">` + bad.map(r => itemHtml(r.x, d, r.e, open)).join("") + `</ul>`;
    if (!c.wait && rest.length) h += open ? `<ul class="tc-list tc-rest">` + rest.map(r => itemHtml(r.x, d, r.e, true)).join("") + `</ul><p><button type="button" class="chip ghost" data-tc="tog">${esc(T.less)}</button></p>`
      : `<p class="tc-morep"><button type="button" class="tc-more" data-tc="tog">${esc(T.more)}</button></p>`;
    if (!c.wait) h += festHtml(d);
    if (rainDays.has(d)) h += rainHtml(d);
    if (!start()) h += `<p class="tc-d1 noprint"><span class="tc-kari">${esc(T.kari)}</span> <span class="fine">${esc(T.need_date)}</span> <label>${esc(T.d1)} <input type="date" data-tc="d1" value="${startP()}"></label> <button type="button" class="chip" data-tc="d1set">${esc(T.check)}</button></p>`;
    if (flash && flash.d === d) h += `<p class="mt-okmsg tc-flash" role="status">${esc(flash.msg)} <button type="button" class="chip ghost" data-tc="undo">${esc(T.undo)}</button></p>`;
    return h + "</div>";
  }
  let seenView = false; const seenIss = new Set();

  // ---------- 雨なら ----------
  const rainPage = {};
  const hav = (a, b) => { const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); };
  function outdoor(x) { const r = rowOf(x); return !!(r && r.out); }
  function rainAlts(d) {
    const xs = items(d), have = new Set(Object.keys(J.load().items)), pts = xs.filter(x => x.ll).map(x => x.ll);
    const c = pts.length ? [pts.reduce((s, p) => s + p[0], 0) / pts.length, pts.reduce((s, p) => s + p[1], 0) / pts.length] : null;
    const areas = [...new Set(xs.map(x => x.a).filter(Boolean))], out = [];
    for (const a of areas) { const D = DATA[a]; if (!D || !D.i) continue; for (const [k, r] of Object.entries(D.i)) { if (!r.in || have.has(k) || r.t === "shop") continue; out.push({ k, a, r, an: nm(D.an, a), dist: c && r.ll ? hav(c, r.ll) : 9e9 }); } }
    const dt = dateOf(d);
    const ok = out.map(z => ({ ...z, e: evaluate({ k: z.k, a: z.a, t: "h", n: nm(z.r.n) }, d) })).filter(z => z.e.st !== "ng");
    ok.sort((a, b) => a.dist - b.dist);
    return { list: ok.slice(0, 9), dt };   // 近い順に9件まで。3件ずつ見せ、「ほかの案」で次の3件へ（1か所に集めない）
  }
  function rainHtml(d, inCard) {
    const xs = items(d), outs = xs.filter(outdoor), st = J.load();
    let h = `<section class="tc-rain" aria-label="${esc(f(T.r_h, { d }))}"><h3>${esc(f(T.r_h, { d }))}</h3>`;
    h += `<p class="tc-rout">${esc(outs.length ? f(T.r_out, { n: outs.map(x => x.n).join(LG === "ja" || LG.startsWith("zh") ? "、" : ", ") }) : T.r_noout)}</p>`;
    const { list } = rainAlts(d), pg = rainPage[d] || 0, show = list.slice(pg * 3, pg * 3 + 3);
    h += `<h4>${esc(T.r_alt)}</h4>`;
    if (show.length) {
      h += `<ul class="tc-alts">` + show.map(z => `<li><b>${esc(nm(z.r.n))}</b> <small>${esc(z.an)}</small><span class="tc-ai">${esc((z.e.st === "nodata" ? [T.nodata] : z.e.info.slice(0, 2).concat(z.e.is.map(i => i.tx))).join(" · "))} · ${esc(T.r_crowd)}</span>`
        + `<span class="tc-src fine">${srcHtml(z.r)}</span><button type="button" class="chip" data-tc="radd" data-k="${esc(z.k)}" data-a="${esc(z.a)}">${esc(T.r_add)}</button></li>`).join("") + `</ul>`;
      if (list.length > 3) h += `<p><button type="button" class="chip ghost" data-tc="rmore">${esc(T.r_more)}</button></p>`;
    } else h += `<p class="fine">${esc(T.r_none)}</p>`;
    if (inCard) return h + `</section>`;   // 出発前のカードでは、決める3つのボタン（このまま行く・短くする・入れ替える）をカードの下にまとめる
    h += `<p class="tc-ropts"><button type="button" class="chip" data-tc="rkeep">${esc(T.r_keep)}</button>`
      + (outs.length ? ` <button type="button" class="chip" data-tc="rshort">${esc(T.r_short)}</button>` : "");
    for (let e = 1; e <= st.days; e++) if (e !== d && items(e).length) h += ` <button type="button" class="chip" data-tc="rswap" data-e="${e}">${esc(f(T.r_swap, { d: e }))}${dateOf(e) ? " · " + esc(wd(dateOf(e))) : ""}</button>`;
    return h + `</p></section>`;
  }
  function rainAct(a, d, b) {
    const snap = snapshot();
    if (a === "rkeep") { setFlash({ msg: T.r_kept, d }); rainDays.delete(d); track("rain_pick", "keep"); lastUndo = null; schedule(); return; }
    if (a === "rmore") { const n = rainAlts(d).list.length; rainPage[d] = ((rainPage[d] || 0) + 1) % Math.max(1, Math.ceil(n / 3)); schedule(); return; }
    if (a === "rshort") { const fx = fxLoad(), outs = items(d).filter(outdoor); outs.forEach(x => { fx.c[x.k] = "y"; delete fx.tm[x.k]; }); localStorage.setItem(FK, JSON.stringify(fx)); setFlash({ msg: f(T.r_shorted, { n: outs.length }), d }); track("rain_pick", "shorten"); }
    if (a === "rswap") { const e = +b.dataset.e, st = J.load(); for (const x of Object.values(st.items)) { if (x.d === d) x.d = e; else if (x.d === e) x.d = d; } J.store(st); setFlash({ msg: f(T.r_swapped, { a: d, b: e }), d }); rainDays.delete(d); track("rain_pick", "swap"); }
    if (a === "radd") {
      const k = b.dataset.k, ar = b.dataset.a, D = DATA[ar], r = D && D.i[k]; if (!r) return;
      const st = J.load(), id = k.split("_h-")[1] || "";
      const it = J.norm({ k, n: nm(r.n), a: ar, an: nm(D.an, ar), ll: r.ll, u: "area/" + ar + ".html", t: "h", d, o: items(d).length + 1, at: Date.now() });
      if (!it || !id) return;
      st.items[k] = it; J.store(st); setFlash({ msg: f(T.r_added, { n: it.n, d }), d }); track("rain_pick", "indoor");
    }
    lastUndo = snap; reload();
  }

  // ---------- 「今日」の出発前のカード ----------
  const DK = "jj_trip_decide_v1";
  function target() {   // 17時からは明日、それまでは今日（旅の日程の中だけ）
    const s = start(); if (!s) return null;
    const st = J.load(), now = new Date(), d0 = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - parse(s)) / 864e5) + 1;
    const d = now.getHours() >= 17 ? d0 + 1 : d0;
    if (d < 1 || d > st.days || !items(d).length) return null;
    return { d, tom: d !== d0 };
  }
  function decideHtml() {
    const tg = target(); if (!tg) return "";
    const { d, tom } = tg, c = dayCheck(d), dt = dateOf(d), rain = !!ck.rain[iso(dt)];
    const areas = [...new Set(items(d).map(x => x.a).filter(Boolean))], D = areas.map(a => DATA[a]).find(v => v && v.jma);
    const st = c.wait ? T.loading : c.ng + c.warn ? f(T.t_chk, { n: c.ng + c.warn }) : c.nod ? f(T.t_nodata, { n: c.nod }) : T.t_go;
    const cls = c.wait ? "wait" : c.ng ? "ng" : c.warn ? "warn" : "ok";
    let h = `<section class="tc-decide tc-${cls} noprint" data-day="${d}"><h2>${esc(f(tom ? T.t_tom : T.t_today, { w: wd(dt) }))}：<span>${esc(st)}</span></h2>`;
    const bad = c.rows.filter(r => r.e.is.length);
    if (!c.wait && bad.length) h += `<ul class="tc-list" data-day="${d}">` + bad.map(r => itemHtml(r.x, d, r.e, false)).join("") + `</ul>`;
    h += `<p class="tc-wx">` + (D ? `<a class="chip" href="${esc(D.jma)}" target="_blank" rel="noopener nofollow" data-goatcounter-click="/hotel-total/out/jma">${esc(f(T.t_jma, { p: D.pf || "" }))} ↗</a> ` : "")
      + `<button type="button" class="chip${rain ? " on" : ""}" data-tc="train" aria-pressed="${rain}">${esc(rain ? T.t_rain_on : T.t_rain)}</button></p>`;
    if (rain) h += rainHtml(d, true);
    h += `<p class="tc-dec"><button type="button" class="${bad.length ? "chip" : "btn"}" data-tc="dgo">${esc(T.t_dgo)}</button> <button type="button" class="chip" data-tc="dshort">${esc(T.t_dshort)}</button> <button type="button" class="chip" data-tc="dswap">${esc(T.t_dswap)}</button></p>`;
    if (swapOpen) { const stt = J.load(); h += `<p class="tc-swp"><span class="fine">${esc(T.t_swap_h)}</span>`; for (let e = 1; e <= stt.days; e++) if (e !== d) h += ` <button type="button" class="chip" data-tc="rswap" data-e="${e}">${esc(f(T.r_swap, { d: e }))}${dateOf(e) ? " · " + esc(wd(dateOf(e))) : ""}</button>`; h += `</p>`; }
    if (flash && flash.d === d && flash.card) h += `<p class="mt-okmsg tc-flash" role="status">${esc(flash.msg)}${lastUndo ? ` <button type="button" class="chip ghost" data-tc="undo">${esc(T.undo)}</button>` : ""}</p>`;
    return h + `</section>`;
  }
  let swapOpen = false;

  // ---------- 画面に書き足す ----------
  let busy = false, pend = false;
  function schedule() { if (pend) return; pend = true; Promise.resolve().then(() => { pend = false; inject(); }); }
  function inject() {
    if (busy) return; busy = true;
    try {
      const xs = Object.values(J.load().items); xs.forEach(x => { if (x.d > 0) need(x.a); });
      list.querySelectorAll(".mt-dayg[data-day], .fx-day[data-day]").forEach(sec => {
        const d = +sec.dataset.day; if (!(d >= 1)) return;
        let box = sec.querySelector(":scope > .tc-wrap");
        if (!box) { box = document.createElement("div"); box.className = "tc-wrap"; const h2 = sec.querySelector(":scope > h2"); if (h2) h2.after(box); else sec.prepend(box); }
        const html = statusHtml(d); if (box.innerHTML !== html) box.innerHTML = html;
      });
      const td = list.querySelector(":scope > .td");
      if (td) {
        let card = td.querySelector(":scope > .tc-wrap-t");
        if (!card) { card = document.createElement("div"); card.className = "tc-wrap-t"; const p = td.querySelector(":scope > .td-day"); if (p) p.after(card); else td.prepend(card); }
        const tg = target(), d = +td.dataset.day;
        let html = decideHtml();
        if (!tg || tg.d !== d) html += statusHtml(d, { norain: false });
        if (card.innerHTML !== html) card.innerHTML = html;
      }
      const sh = sumHtml(); if (sum.innerHTML !== sh) sum.innerHTML = sh;
    } finally { busy = false; }
  }
  new MutationObserver(() => schedule()).observe(list, { childList: true });
  // 「エリアごと」の見方：日ごとの1行が無いので、一覧の上に旅全体の結果を1行（押すと「日程」へ）
  const sum = document.createElement("div"); sum.className = "tc-sum noprint"; list.before(sum);
  function sumHtml() {
    if (list.querySelector(".mt-dayg, .fx-day, .td")) return "";
    const st = J.load(); let bad = 0, first = 0, any = false;
    for (let d = 1; d <= st.days; d++) { if (!items(d).length) continue; const c = dayCheck(d); if (c.wait) return ""; if (c.rows.length > c.nod) any = true; if (c.ng + c.warn) { bad += c.ng + c.warn; first = first || d; } }
    if (!any) return "";
    return bad ? `<p class="tc-day tc-${"warn"}"><button type="button" class="tc-line" data-tc="goday" data-day="${first}">${esc(f(T.sum_bad, { d: first, n: bad }))}</button></p>`
      : `<p class="tc-day tc-ok"><button type="button" class="tc-line" data-tc="goday" data-day="1">${esc(T.sum_ok)}</button></p>`;
  }
  sum.addEventListener("click", ev => { const b = ev.target.closest('[data-tc="goday"]'); if (!b) return; const tb = R.querySelector('.mt-tab[data-v="day"]'); if (tb) tb.click();
    const sec = list.querySelector(`.mt-dayg[data-day="${b.dataset.day}"]`); if (sec) { sec.scrollIntoView({ block: "start" }); const l = sec.querySelector(".tc-line"); if (l) l.focus(); } });

  // ---------- 操作 ----------
  list.addEventListener("click", ev => {
    const b = ev.target.closest("[data-tc]"); if (!b) return;
    const a = b.dataset.tc, box = b.closest(".tc-day, .tc-decide"), d = box ? +box.dataset.day : 0;
    if (a === "tog") { openDays.has(d) ? openDays.delete(d) : openDays.add(d); flash = null; schedule(); return; }
    if (a === "rain") { if (rainDays.has(d)) rainDays.delete(d); else { rainDays.add(d); track("rain_open", "day"); } flash = null; schedule(); return; }
    if (a === "undo") { if (lastUndo) { const s = lastUndo; lastUndo = null; flash = null; restore(s); } return; }
    if (a === "d1set") {
      const inp = box && box.querySelector('input[data-tc="d1"]'), v = inp ? inp.value : "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { if (inp) inp.focus(); return; }
      let o = {}; try { o = JSON.parse(localStorage.getItem("jj_trip_dates_v1")) || {}; } catch (e) {}
      const e2 = addD(parse(v), J.load().days - 1); o.s = v; if (!/^\d{4}-\d{2}-\d{2}$/.test(o.e || "") || o.e < v) o.e = iso(e2);
      try { localStorage.setItem("jj_trip_dates_v1", JSON.stringify(o)); } catch (e) {}
      reload(); return;
    }
    if (a === "fix") {
      const li = b.closest(".tc-it"), k = li && li.dataset.k, st = J.load(), x = st.items[k]; if (!x) return;
      const e = evaluate(x, d), fs = fixes(x, d, e), z = fs[+b.dataset.i]; if (!z) return;
      applyFix(k, d, z); if (box && box.classList.contains("tc-decide")) flash.card = true; return;
    }
    if (a === "train") { const dt = iso(dateOf(d)); if (ck.rain[dt]) delete ck.rain[dt]; else { ck.rain[dt] = 1; track("rain_open", "today"); } ckSave(); flash = null; schedule(); return; }
    if (a === "dgo") { track("today_decide", "go"); lastUndo = null; setFlash({ msg: T.t_went, d, card: true }); swapOpen = false; schedule(); return; }
    if (a === "dshort") {
      const fx = fxLoad(), c = dayCheck(d); let ks = items(d).filter(x => outdoor(x) || c.rows.some(r => r.x.k === x.k && r.e.is.length)).map(x => x.k);
      if (!ks.length) { const ys = items(d); if (ys.length > 1) ks = [ys[ys.length - 1].k]; }
      if (!ks.length) { setFlash({ msg: T.t_short_none, d, card: true }); schedule(); return; }
      const snap = snapshot(); ks.forEach(k => { fx.c[k] = "y"; delete fx.tm[k]; }); localStorage.setItem(FK, JSON.stringify(fx));
      track("today_decide", "shorten"); lastUndo = snap; setFlash({ msg: f(T.r_shorted, { n: ks.length }), d, card: true }); reload(); return;
    }
    if (a === "dswap") { swapOpen = !swapOpen; schedule(); return; }
    if (a === "rswap" && box && box.classList.contains("tc-decide") && b.closest(".tc-swp")) { track("today_decide", "swap"); swapOpen = false; rainAct("rswap", d, b); if (flash) flash.card = true; return; }
    if (a.startsWith("r")) { rainAct(a, d, b); if (flash && box && box.classList.contains("tc-decide")) flash.card = true; }
  });
  addEventListener("storage", e => { if (e.key === CK) { ck = ckLoad(); schedule(); } if (e.key === "jj_trip_dates_v1") schedule(); });
  schedule();
  window.JJTripCheck = { evaluate, dayCheck, hols, fixes };   // 点検（tools/qa_scenarios.js）から使う
})();
