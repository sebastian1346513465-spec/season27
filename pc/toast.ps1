[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime]
[void][Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom, ContentType = WindowsRuntime]
$e = { param($s) [Security.SecurityElement]::Escape($s) }
$x = New-Object Windows.Data.Xml.Dom.XmlDocument
$x.LoadXml("<toast activationType=`"protocol`" launch=`"$(& $e $env:S27_URL)`"><visual><binding template=`"ToastGeneric`"><text>$(& $e $env:S27_TITLE)</text><text>$(& $e $env:S27_BODY)</text></binding></visual></toast>")
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Season27.App').Show([Windows.UI.Notifications.ToastNotification]::new($x))
