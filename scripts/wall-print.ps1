# The printed type on the signed wall's magazine page, its food programme's sticker and its beer mat (item 1925), set with this computer's open typefaces
# (Noto Serif TC, Noto Sans TC) as masks, white on black, six pixels a millimetre, for blender/wallvisitors.py to print in its own inks.
#   powershell -ExecutionPolicy Bypass -File scripts/wall-print.ps1 <work folder>
param([Parameter(Mandatory = $true)][string]$Out)
Add-Type -AssemblyName System.Drawing
$K = 6
$fmt = [System.Drawing.StringFormat]::GenericTypographic
function New-Mask([string]$name, [double]$w, [double]$h, [scriptblock]$draw) {
  $b = New-Object System.Drawing.Bitmap ([int]($w * $K)), ([int]($h * $K)), ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $script:g = [System.Drawing.Graphics]::FromImage($b)
  $g.Clear([System.Drawing.Color]::Black); $g.SmoothingMode = 'AntiAlias'; $g.PixelOffsetMode = 'HighQuality'
  & $draw
  $g.Dispose(); $b.Save((Join-Path $Out "print-$name.png"), [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose()
}
# a run of type, `size` mm tall, its first letter's left top at (x, y) mm: across, or `$down` the page; `fat` mm of outline round it; `track` more between letters; `wide` its letters' breadth
function Add-Run([string]$text, [string]$face, [double]$size, [double]$x, [double]$y, [double]$track = 0, [double]$fat = 0, [bool]$down = $false, [double]$wide = 1, [double]$lean = 0) {
  $fam = New-Object System.Drawing.FontFamily $face
  $em = $size * $K; $px = $x * $K; $py = $y * $K
  foreach ($c in $text.ToCharArray()) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.FillMode = 'Winding'
    $p.AddString([string]$c, $fam, 0, $em, (New-Object System.Drawing.PointF 0, 0), $fmt)
    $adv = if ([int]$c -gt 0x2e80) { $em } else { $f = New-Object System.Drawing.Font($fam, $em, 0, [System.Drawing.GraphicsUnit]::Pixel); $q = $g.MeasureString([string]$c, $f, 9999, $fmt).Width; if ($c -eq ' ') { $q = $em * 0.28 }; $q }
    $m = New-Object System.Drawing.Drawing2D.Matrix
    $m.Translate([single]$px, [single]$py)
    if ($lean) { $m.Shear([single](-$lean), 0) }
    $m.Scale([single]$wide, 1)
    $p.Transform($m)
    if ($fat -gt 0) { $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([single]($fat * 2 * $K)); $pen.LineJoin = 'Round'; $g.DrawPath($pen, $p) }
    $g.FillPath([System.Drawing.Brushes]::White, $p)
    if ($down) { $py += $em + $track * $K } else { $px += $adv * $wide + $track * $K }
  }
}
# a column of set text: `n` letters a line, its lines `lead` mm apart, no line opening on a stop
function Add-Column([string]$text, [int]$n, [string]$face, [double]$size, [double]$x, [double]$y, [double]$lead) {
  $i = 0
  while ($i -lt $text.Length) {
    $m = [Math]::Min($n, $text.Length - $i)
    if ($i + $m -lt $text.Length -and '，。、：」！？'.Contains([string]$text[$i + $m])) { $m++ }
    Add-Run $text.Substring($i, $m) $face $size $x $y 0
    $y += $lead; $i += $m
  }
}
$serif = 'Noto Serif TC'; $black = 'Noto Serif TC Black'; $semi = 'Noto Serif TC SemiBold'; $sans = 'Noto Sans TC Black'; $mid = 'Noto Sans TC Medium'
$one = '　　傍晚四點半，巷子裡的燈籠一亮，隔壁的貓就先到了。老闆聞野不急著招呼，他蹲在爐前挑炭，一根一根疊，像在整理別人寄放的心事。店裡只有八張椅子，吧檯就在火邊。鯖魚下爐前只抹一把海鹽，皮先朝下，等油滴進炭裡「嘶」的一聲，才翻第一次面。'
$two = '「魚會自己說好了沒，我只是負責聽。」他說完，自己先笑了。晚來的人得等，但沒有人抱怨。三十分鐘，剛好喝完一杯冰啤酒，聽隔壁講完一段失戀。魚上桌，皮脆得會響，擠兩滴酸橘，再扒一口白飯，忽然就懂了什麼叫回家。'
New-Mask 'page-black' 130 170 {
  Add-Run '巷食' $black 5 7 3 0.4
  Add-Run 'XIANGSHI' $mid 2.3 19.5 5.2 0.35
  Add-Run '2026 SEP.' $mid 2.3 108 5.2 0.2
  Add-Run '火鉢居酒屋' $black 8.2 7 84 0.3
  Add-Run 'HIBACHI IZAKAYA' $mid 2.5 52 90.4 0.5
  Add-Column $one 12 $serif 2.95 7 98 4.5
  Add-Column $two 12 $serif 2.95 47 98 4.5
  Add-Run '鹽烤鯖魚　每日限量' $mid 2.1 87 127.6 0.1
  Add-Run '16:30 開爐' $semi 4.2 87 135.5 0.1
  Add-Run '八席，不接受訂位' $serif 2.9 87 142.5 0.1
  Add-Run '34' $mid 2.8 118.5 162.6 0.2
}
New-Mask 'page-white' 130 170 {
  Add-Run '巷弄裡的' $black 10.5 112 15 0.6 0 $true
  Add-Run '炭火香' $black 10.5 98.5 24 0.6 0 $true
  Add-Run '本月推薦' $sans 4.3 101.6 86 0.35
}
New-Mask 'sticker-in' 90 90 { Add-Run '飢情' $sans 30 13 14.5 1.5 0 $false 1 0.1; Add-Run '大探索' $sans 17 19.5 47 1.4 0 $false 1 0.1 }
New-Mask 'sticker-line' 90 90 { Add-Run '飢情' $sans 30 13 14.5 1.5 1.1 $false 1 0.1; Add-Run '大探索' $sans 17 19.5 47 1.4 1.0 $false 1 0.1 }
New-Mask 'sticker-out' 90 90 { Add-Run '飢情' $sans 30 13 14.5 1.5 2.5 $false 1 0.1; Add-Run '大探索' $sans 17 19.5 47 1.4 2.3 $false 1 0.1 }
New-Mask 'sticker-white' 90 90 { Add-Run '推薦店家' $sans 9.2 23.6 67 1.2; Add-Run '海島電視' $sans 5.4 33 9.6 0.6 }
New-Mask 'mat' 95 95 { Add-Run '火' $black 40 27.5 12 0; Add-Run 'HIBACHI' $sans 7.2 27.5 63 1.3; Add-Run 'CHARCOAL GRILL' $mid 3.5 30.3 73 0.45 }
