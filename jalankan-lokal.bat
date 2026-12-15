@echo off
rem Menjalankan prototipe Evedget di laptop ini. Tutup jendela ini untuk berhenti.
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python belum terpasang. Pasang dari https://www.python.org/downloads/ lalu jalankan file ini lagi.
  pause
  exit /b 1
)
echo.
echo  Evedget berjalan di http://localhost:8080
echo  Untuk mencoba di HP (satu Wi-Fi dengan laptop): buka http://ALAMAT-IP-LAPTOP:8080
echo  Tutup jendela ini untuk berhenti.
echo.
start "" "http://localhost:8080/index.html"
python -m http.server 8080
