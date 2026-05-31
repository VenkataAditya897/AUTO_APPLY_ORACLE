@echo off

cd /d "%~dp0ZZ_ALL_SCRAPERS"

echo ====================================
echo Running Master Job Pipeline
echo ====================================
echo.

python master_runner.py

echo.
echo ====================================
echo Finished
echo ====================================

pause