# GreEeD VTuber (slime)

The live part of the GreEeD channel: the slime model, its tracker, Slime Link and the phone's Stream page. Runs WHILE streaming.

## Layout (D:\GreEeD)
- `vtuber\` (this folder): `tracker\` slime server + Slime Studio (port 8795) · `link\` Slime Link: chat, OBS, phone Stream page (8790/8791) · `testlab\` calibration page (8796) · `tools\` art + `open-phonebox.vbs` · `slime_output\` art sources.
- `studio\`: after-stream clips/edits/scheduling. Separate project, never runs while streaming. Don't import from it.
- `brand\`: shared logo, thumbnails, icons. Read-only from here.

## Rules
- Start everything with `start_vtuber.bat`; stop with `stop_vtuber.bat`. Read INTEGRATION.md first.
- PhoneBox is an installed app (`%LOCALAPPDATA%\PhoneBox`, config `%APPDATA%\PhoneBox\config.json`); it runs on its own. Change its pages only through `link\install_phone_page.py` (it backs up the config).
- Sign-ins live in `%LOCALAPPDATA%\StreamPrep` (name is historical). Never print or share them.
- No absolute paths in code: use paths relative to the script (`%~dp0`, `Path(__file__)`). Nothing in OneDrive.
- Never post or change anything public (YouTube, Kick) without the owner's yes in chat.
- The Claude desktop app keeps a PRIVATE copy of AppData: programs started from a Claude session may not see the real sign-ins or PhoneBox install. Start or inspect real things through the owner's terminal, and let the owner use the Desktop shortcuts. Never install apps from inside Claude. Changes to Windows startup are the owner's.
