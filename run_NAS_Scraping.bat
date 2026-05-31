@echo off

echo Starting Chrome Debug Mode...

start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" ^
--remote-debugging-port=9222 ^
--user-data-dir="C:\playwright-profile"

timeout /t 5 >nul

echo Starting NAS Scraper...

cd /d C:\Users\venka\Desktop\autoapply-ai\Z_nas-scraper

node index.js

pause