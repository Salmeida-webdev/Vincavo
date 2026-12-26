[Setup]
AppId={{C7793A1C-8E9A-4D52-98BF-4D7E86F3C0D2}
AppName=Vincavo
AppVersion=1.0.0
AppPublisher=LMX Soluções Digitais
DefaultDirName={autopf}\Vincavo
DefaultGroupName=Vincavo
OutputDir=output
OutputBaseFilename=Vincavo-Setup
Compression=lzma2
SolidCompression=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
WizardStyle=modern
UninstallDisplayIcon={app}\Vincavo.exe

[Files]
Source: "publish\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "redist\MicrosoftEdgeWebView2RuntimeInstallerX64.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall

[Icons]
Name: "{group}\Vincavo"; Filename: "{app}\Vincavo.exe"
Name: "{autodesktop}\Vincavo"; Filename: "{app}\Vincavo.exe"; Tasks: desktopicon

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"

[Run]
Filename: "{tmp}\MicrosoftEdgeWebView2RuntimeInstallerX64.exe"; Parameters: "/silent /install"; StatusMsg: "Instalando componentes do Windows..."; Check: NeedsWebView
Filename: "{app}\Vincavo.exe"; Description: "Abrir Vincavo"; Flags: nowait postinstall skipifsilent

[Code]
function NeedsWebView: Boolean;
var Version: String;
begin
 Result := not (RegQueryStringValue(HKLM64,'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}','pv',Version) or
 RegQueryStringValue(HKCU,'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}','pv',Version));
end;
