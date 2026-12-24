# A Windows notification, kept in the notification centre till it's read: scripts/notify.ps1 <title> <text> (item 1911; scripts/nightly-push.mjs)
param([Parameter(Mandatory)][string]$Title, [Parameter(Mandatory)][string]$Text)
$null = [Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
$toast = [Windows.UI.Notifications.ToastNotificationManager]::GetTemplateContent([Windows.UI.Notifications.ToastTemplateType]::ToastText02)
$lines = $toast.GetElementsByTagName('text')
$null = $lines.Item(0).AppendChild($toast.CreateTextNode($Title))
$null = $lines.Item(1).AppendChild($toast.CreateTextNode($Text))
# (in Windows PowerShell's name: Windows shows only those of a program it knows)
$as = [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}\WindowsPowerShell\v1.0\powershell.exe')
$as.Show([Windows.UI.Notifications.ToastNotification]::new($toast))
"notification: $($as.Setting)"
