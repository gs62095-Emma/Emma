# GiraffePiggy 長頸鹿伸手存錢筒模組
來源：「段考訂正·吃豆大冒險」網頁（claude.ai artifact B3T64F4DgktjEqZd3pCVJS）的「長頸鹿存錢筒＋寶盒＋今日統計」，2027-01-01 抽出成獨立模組。
檔案：piggy.js、piggy.css、demo.html（試玩）。純 SVG 繪製，沒有圖檔。
功能：錢幣拖到黃色圓盤（或點一下）→ 蓋子打開、長頸鹿探頭伸蹄拿錢 → 累積總額與 10/5/1 元枚數、5 種箱色（小黃/粉/藍/紫/綠）、寶盒（0/5/10 元三選一）、今日統計。
接法：載入 piggy.css 與 piggy.js → `GiraffePiggy.init({storeKey, className, onChange})` → `await GiraffePiggy.deposit(name, 元數, 標題, 來源)`（自動拆成 10/5/1 錢幣）。`open("",[],標題)` 看存款、`chests(name,原因)` 寶盒、`stats()` 今日統計、`total()` 總額。
資料：預設存 localStorage；可用 init({state, save}) 交給宿主保存（state={tot,col,log}）。
注意：整個班共用一個存錢箱（原設計）；今日統計文字寫「寶盒／瑪利歐」，來源 src==="mario" 計入瑪利歐、"chest" 計入寶盒。尚未接入任何網站。
