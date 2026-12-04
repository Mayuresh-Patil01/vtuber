' Opens PhoneBox settings: starts the PhoneBox agent if it isn't running, then opens its page.
Set sh = CreateObject("WScript.Shell")
exe = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\PhoneBox\app\PhoneBoxAgent.exe"
url = "http://127.0.0.1:8765"

Function IsUp()
  On Error Resume Next
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  http.setTimeouts 1000, 1000, 2000, 2000
  http.Open "GET", url, False
  http.Send
  IsUp = (Err.Number = 0 And http.Status = 200)
  On Error GoTo 0
End Function

Set fso = CreateObject("Scripting.FileSystemObject")
If Not fso.FileExists(exe) Then exe = sh.ExpandEnvironmentStrings("%USERPROFILE%") & "\AppData\Local\PhoneBox\app\PhoneBoxAgent.exe"

If Not IsUp() Then
  If Not fso.FileExists(exe) Then
    MsgBox "PhoneBox isn't installed where expected:" & vbCrLf & exe, vbExclamation, "PhoneBox"
    WScript.Quit 1
  End If
  sh.CurrentDirectory = fso.GetParentFolderName(exe)
  On Error Resume Next
  sh.Run """" & exe & """", 1, False
  If Err.Number <> 0 Then
    MsgBox "Couldn't start PhoneBox (" & Err.Description & ")." & vbCrLf & "Try running it directly: " & exe, vbExclamation, "PhoneBox"
    WScript.Quit 1
  End If
  On Error GoTo 0
  For i = 1 To 30
    WScript.Sleep 1000
    If IsUp() Then Exit For
  Next
End If
sh.Run url
