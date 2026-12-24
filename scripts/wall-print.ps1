# The printed type on the signed wall's magazine page, its food programme's sticker and its beer mat, and on the cork board's till slip, stamp card and fortune
# (item 1925), set with this computer's open typefaces (Noto Serif TC, Noto Sans TC) as masks, white on black, six pixels a millimetre, for
# blender/wallvisitors.py and blender/wallnotes.py to print in their own inks.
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
    $adv = if ([int]$c -gt 0x2e80) { $em } else { $font = New-Object System.Drawing.Font($fam, $em, 0, [System.Drawing.GraphicsUnit]::Pixel); $q = $g.MeasureString([string]$c, $font, 9999, $fmt).Width; if ($c -eq ' ') { $q = $em * 0.28 }; $q }
    $m = New-Object System.Drawing.Drawing2D.Matrix
    $m.Translate([single]$px, [single]$py)
    if ($lean) { $m.Shear([single](-$lean), 0) }
    $m.Scale([single]$wide, 1)
    $p.Transform($m)
    # (two characters these faces haven't got, lent by a thinner one: thickened to match)
    $f = if ('焼来'.Contains([string]$c)) { $fat + $size * 0.024 } else { $fat }
    if ($f -gt 0) { $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([single]($f * 2 * $K)); $pen.LineJoin = 'Round'; $g.DrawPath($pen, $p) }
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
# ---- the cork board's (blender/wallnotes.py): what a till, a printer and a shrine would have set, for a page in Chinese and for one in Japanese or English
function Add-Middle([string]$text, [string]$face, [double]$size, [double]$cx, [double]$y, [double]$track = 0, [double]$fat = 0) {
  $f = New-Object System.Drawing.Font((New-Object System.Drawing.FontFamily $face), ($size * $K), 0, [System.Drawing.GraphicsUnit]::Pixel)
  $w = 0; foreach ($c in $text.ToCharArray()) { $w += $(if ([int]$c -gt 0x2e80) { $size } elseif ($c -eq ' ') { $size * 0.28 } else { $g.MeasureString([string]$c, $f, 9999, $fmt).Width / $K }) + $track }
  Add-Run $text $face $size ($cx - ($w - $track) / 2) $y $track $fat
}
function Add-Right([string]$text, [string]$face, [double]$size, [double]$x, [double]$y) {
  $f = New-Object System.Drawing.Font((New-Object System.Drawing.FontFamily $face), ($size * $K), 0, [System.Drawing.GraphicsUnit]::Pixel)
  $w = 0; foreach ($c in $text.ToCharArray()) { $w += $(if ([int]$c -gt 0x2e80) { $size } elseif ($c -eq ' ') { $size * 0.28 } else { $g.MeasureString([string]$c, $f, 9999, $fmt).Width / $K }) }
  Add-Run $text $face $size ($x - $w) $y
}
function Add-Slip([string[]]$t) {
  Add-Middle $t[0] $sans 6 37 6.2 0.4
  Add-Middle '2026/10/05 21:40' $mid 3.9 36 14.4 0.15
  Add-Run $t[1] $mid 4.1 9 20.4; Add-Right $t[2] $mid 4.1 63 20.4
  foreach ($y in 27.4, 53) { for ($x = 9.0; $x -lt 62; $x += 2.4) { $g.FillRectangle([System.Drawing.Brushes]::White, [single]($x * $K), [single]($y * $K), [single](1.5 * $K), [single](0.42 * $K)) } }
  Add-Run $t[3] $mid 5.2 9 34; Add-Right $t[4] $mid 5.2 63 34
  Add-Run $t[5] $mid 5.2 9 44; Add-Right $t[6] $mid 5.2 63 44
  Add-Run $t[7] $sans 5.8 9 55; Add-Right $t[8] $sans 5.8 63 55
}
New-Mask 'slip' 72 86 { Add-Slip '火鉢居酒屋', '桌 3', '2 位', '鹽烤鯖魚套餐', '290', '瓶裝啤酒 2', '252', '合計', 'NT$ 542' }
New-Mask 'slipJa' 72 86 { Add-Slip '火鉢居酒屋', '卓 3', '2 名', '鯖定食', '290', '瓶ビール 2', '252', '合計', 'NT$ 542' }
New-Mask 'stamps' 100 60 { Add-Run '集點卡' $sans 7.6 16 5.4 1.2; Add-Middle '集滿 10 點送烤飯糰' $mid 4.4 50 49.4 0.5 }
New-Mask 'stampsJa' 100 60 { Add-Run 'スタンプカード' $sans 6.2 16 6.2 0.2; Add-Middle '10個で焼きおにぎり' $mid 4.4 50 49.4 0.5 }
function Add-Fortune([string[]]$t) {
  Add-Middle $t[0] $black 6.4 20 16.4 1.0
  Add-Run '大' $black 17 11.5 24 0 0.25; Add-Run '吉' $black 17 11.5 42 0 0.25
  for ($i = 0; $i -lt 3; $i++) { $x = 27.2 - $i * 9.6; Add-Run $t[1 + 2 * $i] $black 5.8 $x 65 0.3 0 $true; Add-Run $t[2 + 2 * $i] $semi 5.8 $x (66.8 + 6.1 * $t[1 + 2 * $i].Length) 0.3 0 $true }
}
New-Mask 'fortune' 40 110 { Add-Fortune '御神籤', '願望', '必成', '待人', '會來', '商賣', '大興' }
New-Mask 'fortuneJa' 40 110 { Add-Fortune 'おみくじ', '願望', '叶う', '待人', '来る', '商売', '繁盛' }
