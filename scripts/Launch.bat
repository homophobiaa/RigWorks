@echo off
setlocal
title RigWorks
pushd "%~dp0.." || goto path_failed
set "rig_action=%~1"
shift
set "rig_result=1"

call :find_pwsh
if defined rig_pwsh goto launch

echo.
echo   RigWorks launcher needs PowerShell 7.4 or newer to run its automation.
where.exe winget.exe >nul 2>&1
if errorlevel 1 goto install_help

choice /c YN /n /m "  Install or update PowerShell using winget now? [Y/N] "
if not "%errorlevel%"=="1" goto install_help
winget.exe install --id Microsoft.PowerShell --exact --source winget
if errorlevel 1 echo   winget did not complete successfully.
call :find_pwsh
if not defined rig_pwsh goto install_help

:launch
"%rig_pwsh%" -NoLogo -NoProfile -ExecutionPolicy Bypass -File "scripts\%rig_action%.ps1" %1 %2 %3 %4 %5 %6 %7 %8 %9
set "rig_result=%errorlevel%"
goto finish

:install_help
echo   Install PowerShell 7.4+ from https://aka.ms/PowerShell-Release
echo   Then reopen the launcher. Manual setup is also available in README.md.
goto finish

:path_failed
echo   Could not open the RigWorks folder.
pause
exit /b 1

:finish
popd
echo.
if not "%rig_result%"=="0" echo   Launcher exited with code %rig_result%.
pause
exit /b %rig_result%

:find_pwsh
set "rig_pwsh="
call :probe "%ProgramFiles%\PowerShell\7\pwsh.exe"
if not defined rig_pwsh if defined ProgramW6432 call :probe "%ProgramW6432%\PowerShell\7\pwsh.exe"
if not defined rig_pwsh for /f "delims=" %%P in ('where.exe $PATH:pwsh.exe 2^>nul') do if not defined rig_pwsh call :probe "%%P"
exit /b

:probe
if not exist "%~1" exit /b
"%~1" -NoLogo -NoProfile -NonInteractive -Command "if ($PSVersionTable.PSVersion -lt [version]'7.4') { exit 1 }" >nul 2>&1
if not errorlevel 1 set "rig_pwsh=%~1"
exit /b
