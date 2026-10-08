# SNS 카드 일괄 캡처: 로컬 서버(python -m http.server 5173) 켜 둔 상태에서 실행
$root=Split-Path -Parent $MyInvocation.MyCommand.Path
$chrome="C:\Program Files\Google\Chrome\Application\chrome.exe"
$names=@{saju=@("00_thumbnail","01_saju_wongook","02_ability","03_life_flow","04_month_table","05_month_text","06_detail","07_link");gh=@("00_thumbnail","01_score","02_chemistry","03_fight","04_good_days","05_ddi_table","06_month_flow","07_link")}
$dirs=@{saju="saju";gh="gunghap"}
foreach($set in "saju","gh"){ foreach($fmt in "post","story"){
  $h= if($fmt -eq "story"){960}else{675}
  $dir=Join-Path $root ("out\"+$dirs[$set]+"_"+$fmt); New-Item -ItemType Directory -Force $dir | Out-Null
  for($i=0;$i -lt 8;$i++){
    $out=Join-Path $dir ($names[$set][$i]+".png")
    $url="http://localhost:5173/promo/sns/shot.html?set=$set&i=$i&fmt=$fmt"
    Start-Process -FilePath $chrome -ArgumentList @("--headless=new","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=2","--window-size=540,$h","--virtual-time-budget=25000","--host-resolver-rules=`"MAP novxbimaerfjszsxejlt.supabase.co ~NOTFOUND`"","--user-data-dir=$env:TEMP\chromeshot","--screenshot=`"$out`"","`"$url`"") -Wait
    Write-Output $out
  }
}}
