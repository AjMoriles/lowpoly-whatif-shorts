@echo off
rem Windows: setup.cmd [--voice]   (same as: py kit.py setup [--voice])
cd /d "%~dp0"
where py >nul 2>nul && (py kit.py setup %*) || (python kit.py setup %*)
