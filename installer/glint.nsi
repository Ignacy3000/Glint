; Instalator Glint – instaluje bez uprawnień administratora do %LOCALAPPDATA%\Programs\Glint
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"

!ifndef VERSION
  !define VERSION "1.0.0"
!endif
!define APPNAME "Glint"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Glint"

Name "${APPNAME}"
OutFile "..\dist\Glint-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Glint"
InstallDirRegKey HKCU "Software\Glint" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "Glint ${VERSION} · Flint Studio"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Glint"
VIAddVersionKey "FileDescription" "Instalator Glint"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "Flint Studio"
VIAddVersionKey "LegalCopyright" "© 2026 Flint Studio"

!define MUI_ICON "..\icons\icon.ico"
!define MUI_UNICON "..\icons\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Witaj w Glint"
!define MUI_WELCOMEPAGE_TEXT "Własne, szklane powiadomienia dla WhatsAppa, Discorda i innych aplikacji.$\r$\n$\r$\nInstalator doda Glint do menu Start i nie potrzebuje uprawnień administratora."
!define MUI_FINISHPAGE_RUN "$INSTDIR\Glint.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Uruchom Glint"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Polish"

Function .onInit
  ; WebView2 jest w Windows 10/11 – sprawdzamy na wszelki wypadek
  ReadRegStr $0 HKLM "SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${If} $0 == ""
    ReadRegStr $0 HKCU "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${EndIf}
  ${If} $0 == ""
    ReadRegStr $0 HKLM "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${EndIf}
  ${If} $0 == ""
    MessageBox MB_YESNO|MB_ICONINFORMATION "Glint potrzebuje składnika Microsoft Edge WebView2, którego nie znaleziono.$\r$\n$\r$\nOtworzyć stronę pobierania?" IDNO +2
    ExecShell "open" "https://go.microsoft.com/fwlink/p/?LinkId=2124703"
  ${EndIf}
FunctionEnd

Section "Glint" SecMain
  SetOutPath "$INSTDIR"
  nsExec::Exec 'taskkill /IM Glint.exe /F'
  Sleep 400
  File "..\dist\stage\Glint.exe"
  File /nonfatal "..\dist\stage\WebView2Loader.dll"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"
  CreateShortCut "$SMPROGRAMS\Glint.lnk" "$INSTDIR\Glint.exe" "" "$INSTDIR\Glint.exe" 0
  WriteRegStr HKCU "Software\Glint" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "Glint"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "Flint Studio"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\Glint.exe"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM Glint.exe /F'
  Sleep 400
  Delete "$INSTDIR\Glint.exe"
  Delete "$INSTDIR\WebView2Loader.dll"
  Delete "$INSTDIR\Odinstaluj.exe"
  RMDir "$INSTDIR"
  Delete "$SMPROGRAMS\Glint.lnk"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Glint"
  DeleteRegKey HKCU "${UNINST_KEY}"
  DeleteRegKey HKCU "Software\Glint"
  MessageBox MB_YESNO|MB_ICONQUESTION "Usunąć też ustawienia, historię i Twoje dźwięki?" IDNO keep
    RMDir /r "$APPDATA\pl.glint.app"
  keep:
SectionEnd
