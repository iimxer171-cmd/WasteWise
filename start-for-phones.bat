@echo off
REM ===========================================================================
REM  WasteWise for phones - like start.bat, but phones and other laptops on the
REM  same Wi-Fi can open the site too (no internet needed, the Wi-Fi only links
REM  the devices). The address and a QR code are shown on http://localhost:4000/phone
REM
REM  Anyone on the same Wi-Fi can then open the site, so use it on a network you
REM  trust (a phone's hotspot or the class network). Use start.bat otherwise.
REM ===========================================================================
set "HOST=0.0.0.0"
set "WASTEWISE_OPEN_PATH=/phone"
call "%~dp0start.bat"
