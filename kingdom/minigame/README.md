# MarioMG 獎勵小遊戲模組（馬力歐風格平台跳躍）
來源：「英語冒險島」(sage-jelly-8f85f7.netlify.app) 的獎勵小遊戲，2027-01-01 抽出成獨立模組。
檔案：mg-module.js（遊戲＋適配層）、mg-style.css（遊戲 CSS）、mg-theme.css（預設主題變數/按鈕，宿主已有可刪）、img/（63 張 webp，原創角色圖）、demo.html（試玩）、mg-source.orig.js（原始未改程式，備查）。
接法：載入兩個 CSS 與 mg-module.js → `MarioMG.init({base:"minigame/", students:[{name,img,cls}], settings:{sfx:true,vol:1,castMode:"",cls:""}, onDone(r){…}})` → `MarioMG.invite()`（抽人＋10 秒倒數＋操作說明）或 `MarioMG.start({name})`（直接玩）；`MarioMG.schedule(true)` 每 15–25 分鐘自動邀請。
結算：onDone({name,coins,bonus,points})，points=(coins+bonus)/10；本模組不發獎，由宿主決定。
玩法：3 關、61–119 秒、5 顆愛心、金幣／錢袋階梯／問號磚／蘑菇／花（火球 Alt）／星星／烏龜蝸牛史萊姆／熔岩火山城堡；鍵盤 ←→/AD、Space/↑/W、Alt，觸控有 ◀ ▶ 🔥 Jump 鈕。
注意：學生臉圖可由 student.img（經 blobUrl 轉換）傳入；沒有臉圖時顯示空白臉。遊戲內文字目前為英文。尚未接入任何網站（sw.js 快取、離線 zip 都還沒加）。
