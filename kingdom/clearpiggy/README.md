# ClearPiggy 透明小鹿存錢筒模組
來源：「數學2上」網站（gs62095-Emma/math2，gs62095-emma.github.io/math2）的長頸鹿撲滿，2027-01-01 抽出成獨立模組。
檔案：clearpiggy.js、clearpiggy.css、img/（pig-yellow/pink/blue/purple/green.webp 透明小鹿 5 色；a_hat/bow/glasses.webp 三件服裝）、demo.html。
功能：金幣一枚一枚飛進透明小鹿的肚子、每存 5 枚肚子多堆一枚、總數與進度條（預設 350 枚目標）、點小鹿換裝（解鎖條件由宿主決定）、選顏色畫面。
接法：`ClearPiggy.init({base:"clearpiggy/", goal:350, state:()=>({bs,cl}), onWear(wear){…}})` → `const pg=ClearPiggy.mount(容器,{color,total,wear})` → `await pg.deposit(n)`；`pg.setTotal/setWear/setColor`；`ClearPiggy.pickColor(容器,目前色,cb)`。
注意：模組只管畫面與動畫；金幣數、兌換禮物（原站是 350 枚申請兌換）、換色資格（兌換後一次）、雲端同步，都在原站自己的程式，沒有搬進來，接入時由宿主處理。與「長頸鹿伸手存錢筒」(GiraffePiggy) 是兩個不同模組。尚未接入任何網站。
