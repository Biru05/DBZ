// The opening runs independently of roster hydration. Only the film needs media.
(() => {
  "use strict";
  const root = document.getElementById("app");
  if (!Element.prototype.animate || !window.HTMLVideoElement) return;
  root.insertAdjacentHTML("beforebegin", `<section hidden id="film" role="dialog" aria-modal="true" aria-label="Battleverse opening film">
<canvas width="40" height="60" aria-hidden="true"></canvas>
<div id="opening">
  <div class="opening-brand">DRAGON BALL <b>Z</b></div>
  <button id="begin" aria-describedby="audio-note"><span aria-hidden="true"></span> TAP TO BEGIN</button>
  <small id="audio-note">PLAYS WITH SOUND</small>
</div>
<video playsinline preload="none" aria-label="Battleverse introduction"></video>
<div id="notice" hidden role="status"></div>
<div id="impact" hidden>
<img id="clash" alt="" src="assets/clash.jpg" decoding="async" fetchpriority="low">
<div id="ink"></div>
<svg id="cinders" aria-hidden="true" viewBox="-800 -800 1600 1600" preserveAspectRatio="xMidYMid slice">
<ellipse cx="-422.3" cy="-634.9" rx="2.3" ry="1.2" transform="rotate(-137 -422.3 -634.9)" opacity="0.58" fill="#ffb748"/>
<ellipse cx="480.7" cy="424.3" rx="2.9" ry="0.8" transform="rotate(35 480.7 424.3)" opacity="0.42" fill="#fff5c8"/>
<ellipse cx="-381.2" cy="708.7" rx="1.7" ry="0.4" transform="rotate(111 -381.2 708.7)" opacity="0.49" fill="#fff5c8"/>
<ellipse cx="-304.2" cy="203.2" rx="8.8" ry="1.9" transform="rotate(158 -304.2 203.2)" opacity="0.36" fill="#f68121"/>
<ellipse cx="-260.2" cy="-179.3" rx="2.0" ry="0.9" transform="rotate(-152 -260.2 -179.3)" opacity="0.96" fill="#f68121"/>
<ellipse cx="544.7" cy="-788.5" rx="4.0" ry="1.0" transform="rotate(-61 544.7 -788.5)" opacity="0.84" fill="#fff5c8"/>
<ellipse cx="-137.7" cy="158.3" rx="2.5" ry="1.3" transform="rotate(125 -137.7 158.3)" opacity="0.87" fill="#fff5c8"/>
<ellipse cx="236.8" cy="321.4" rx="2.7" ry="0.7" transform="rotate(41 236.8 321.4)" opacity="0.94" fill="#f68121"/>
<ellipse cx="212.3" cy="-357.9" rx="4.7" ry="1.1" transform="rotate(-65 212.3 -357.9)" opacity="0.69" fill="#ffb748"/>
<ellipse cx="-638.4" cy="-701.4" rx="3.7" ry="0.8" transform="rotate(-129 -638.4 -701.4)" opacity="0.47" fill="#ffb748"/>
<ellipse cx="695.3" cy="-334.5" rx="1.2" ry="0.4" transform="rotate(-38 695.3 -334.5)" opacity="0.98" fill="#ffb748"/>
<ellipse cx="375.8" cy="735.8" rx="1.0" ry="0.4" transform="rotate(77 375.8 735.8)" opacity="0.84" fill="#ffb748"/>
<ellipse cx="578.2" cy="591.2" rx="2.9" ry="1.8" transform="rotate(49 578.2 591.2)" opacity="0.93" fill="#ffb748"/>
<ellipse cx="-581.7" cy="-189.4" rx="6.2" ry="2.4" transform="rotate(-177 -581.7 -189.4)" opacity="0.33" fill="#fff5c8"/>
<ellipse cx="-215.7" cy="487.0" rx="8.7" ry="2.4" transform="rotate(112 -215.7 487.0)" opacity="0.45" fill="#fff5c8"/>
<ellipse cx="-618.2" cy="-700.5" rx="6.9" ry="1.9" transform="rotate(-117 -618.2 -700.5)" opacity="0.72" fill="#f68121"/>
<ellipse cx="-14.9" cy="-401.5" rx="4.4" ry="2.4" transform="rotate(-91 -14.9 -401.5)" opacity="0.84" fill="#ffb748"/>
<ellipse cx="242.6" cy="-479.6" rx="2.4" ry="0.8" transform="rotate(-63 242.6 -479.6)" opacity="0.45" fill="#ffb748"/>
<ellipse cx="-402.3" cy="622.9" rx="6.8" ry="2.1" transform="rotate(109 -402.3 622.9)" opacity="0.48" fill="#fff5c8"/>
<ellipse cx="41.1" cy="435.7" rx="2.9" ry="1.2" transform="rotate(79 41.1 435.7)" opacity="0.92" fill="#ffb748"/>
<ellipse cx="104.6" cy="784.9" rx="5.9" ry="1.2" transform="rotate(87 104.6 784.9)" opacity="0.85" fill="#f68121"/>
<ellipse cx="-735.2" cy="-180.0" rx="6.3" ry="1.3" transform="rotate(-164 -735.2 -180.0)" opacity="0.96" fill="#fff5c8"/>
<ellipse cx="-261.5" cy="251.1" rx="7.8" ry="2.0" transform="rotate(146 -261.5 251.1)" opacity="0.67" fill="#f68121"/>
<ellipse cx="482.2" cy="481.8" rx="3.1" ry="1.1" transform="rotate(45 482.2 481.8)" opacity="0.90" fill="#ffb748"/>
<ellipse cx="738.8" cy="269.4" rx="2.3" ry="0.5" transform="rotate(9 738.8 269.4)" opacity="0.98" fill="#f68121"/>
<ellipse cx="570.1" cy="592.1" rx="5.6" ry="1.8" transform="rotate(45 570.1 592.1)" opacity="0.58" fill="#ffb748"/>
<ellipse cx="-450.3" cy="-794.8" rx="3.1" ry="2.3" transform="rotate(-108 -450.3 -794.8)" opacity="0.38" fill="#ffb748"/>
<ellipse cx="605.9" cy="-477.3" rx="4.6" ry="1.8" transform="rotate(-26 605.9 -477.3)" opacity="0.84" fill="#ffb748"/>
<ellipse cx="664.4" cy="-96.6" rx="2.2" ry="0.5" transform="rotate(-20 664.4 -96.6)" opacity="0.69" fill="#ffb748"/>
<ellipse cx="173.0" cy="-578.0" rx="4.9" ry="1.1" transform="rotate(-73 173.0 -578.0)" opacity="0.31" fill="#ffb748"/>
<ellipse cx="524.1" cy="-663.8" rx="4.2" ry="1.5" transform="rotate(-43 524.1 -663.8)" opacity="0.52" fill="#fff5c8"/>
<ellipse cx="413.9" cy="568.8" rx="1.9" ry="1.2" transform="rotate(66 413.9 568.8)" opacity="0.86" fill="#ffb748"/>
<ellipse cx="20.0" cy="-105.7" rx="9.4" ry="2.1" transform="rotate(-92 20.0 -105.7)" opacity="0.92" fill="#fff5c8"/>
<ellipse cx="219.1" cy="687.6" rx="2.4" ry="1.4" transform="rotate(74 219.1 687.6)" opacity="0.56" fill="#fff5c8"/>
<ellipse cx="-517.8" cy="-561.1" rx="3.7" ry="1.4" transform="rotate(-131 -517.8 -561.1)" opacity="0.93" fill="#f68121"/>
<ellipse cx="-530.1" cy="237.0" rx="1.1" ry="0.6" transform="rotate(164 -530.1 237.0)" opacity="0.72" fill="#f68121"/>
<ellipse cx="-678.9" cy="-407.3" rx="5.8" ry="2.1" transform="rotate(-141 -678.9 -407.3)" opacity="0.99" fill="#f68121"/>
<ellipse cx="-797.3" cy="-715.3" rx="7.8" ry="2.2" transform="rotate(-126 -797.3 -715.3)" opacity="0.85" fill="#f68121"/>
<ellipse cx="-311.0" cy="588.0" rx="7.5" ry="2.0" transform="rotate(116 -311.0 588.0)" opacity="0.40" fill="#f68121"/>
<ellipse cx="-220.5" cy="259.3" rx="1.1" ry="0.7" transform="rotate(120 -220.5 259.3)" opacity="0.87" fill="#fff5c8"/>
<ellipse cx="-343.4" cy="703.2" rx="3.5" ry="0.8" transform="rotate(121 -343.4 703.2)" opacity="0.92" fill="#fff5c8"/>
<ellipse cx="-155.9" cy="697.9" rx="2.9" ry="0.7" transform="rotate(97 -155.9 697.9)" opacity="0.51" fill="#fff5c8"/>
<ellipse cx="407.3" cy="-658.1" rx="5.1" ry="1.1" transform="rotate(-70 407.3 -658.1)" opacity="0.43" fill="#ffb748"/>
<ellipse cx="257.6" cy="788.0" rx="2.7" ry="0.5" transform="rotate(86 257.6 788.0)" opacity="0.42" fill="#ffb748"/>
<ellipse cx="280.6" cy="392.3" rx="7.6" ry="1.6" transform="rotate(49 280.6 392.3)" opacity="0.95" fill="#ffb748"/>
<ellipse cx="609.7" cy="-420.1" rx="3.0" ry="1.4" transform="rotate(-39 609.7 -420.1)" opacity="0.82" fill="#f68121"/>
<ellipse cx="202.9" cy="794.3" rx="6.4" ry="2.2" transform="rotate(73 202.9 794.3)" opacity="0.87" fill="#ffb748"/>
<ellipse cx="-98.7" cy="141.0" rx="4.4" ry="0.9" transform="rotate(124 -98.7 141.0)" opacity="0.69" fill="#ffb748"/>
<ellipse cx="-153.3" cy="-178.2" rx="1.5" ry="0.4" transform="rotate(-132 -153.3 -178.2)" opacity="0.98" fill="#f68121"/>
<ellipse cx="671.9" cy="166.1" rx="1.7" ry="1.0" transform="rotate(7 671.9 166.1)" opacity="0.46" fill="#ffb748"/>
<ellipse cx="628.1" cy="444.7" rx="1.5" ry="0.7" transform="rotate(29 628.1 444.7)" opacity="0.96" fill="#fff5c8"/>
<ellipse cx="-163.3" cy="130.9" rx="6.8" ry="1.7" transform="rotate(142 -163.3 130.9)" opacity="0.31" fill="#fff5c8"/>
<ellipse cx="-548.0" cy="-645.2" rx="1.1" ry="0.4" transform="rotate(-142 -548.0 -645.2)" opacity="0.34" fill="#f68121"/>
<ellipse cx="-337.5" cy="624.4" rx="7.7" ry="1.8" transform="rotate(123 -337.5 624.4)" opacity="0.97" fill="#f68121"/>
<ellipse cx="351.1" cy="95.9" rx="7.5" ry="1.8" transform="rotate(17 351.1 95.9)" opacity="0.65" fill="#fff5c8"/>
<ellipse cx="-455.9" cy="-323.0" rx="4.0" ry="1.4" transform="rotate(-155 -455.9 -323.0)" opacity="0.92" fill="#f68121"/>
<ellipse cx="-173.9" cy="291.4" rx="5.6" ry="2.1" transform="rotate(117 -173.9 291.4)" opacity="0.60" fill="#fff5c8"/>
<ellipse cx="-354.2" cy="281.9" rx="4.4" ry="1.0" transform="rotate(129 -354.2 281.9)" opacity="0.38" fill="#f68121"/>
<ellipse cx="517.4" cy="-428.8" rx="4.8" ry="1.5" transform="rotate(-33 517.4 -428.8)" opacity="0.43" fill="#ffb748"/>
<ellipse cx="794.3" cy="330.3" rx="11.4" ry="2.3" transform="rotate(19 794.3 330.3)" opacity="0.89" fill="#f68121"/>
<ellipse cx="139.6" cy="-628.5" rx="8.1" ry="1.7" transform="rotate(-83 139.6 -628.5)" opacity="0.75" fill="#ffb748"/>
<ellipse cx="160.2" cy="-740.4" rx="3.9" ry="1.7" transform="rotate(-67 160.2 -740.4)" opacity="0.76" fill="#ffb748"/>
<ellipse cx="534.0" cy="491.7" rx="1.2" ry="0.6" transform="rotate(37 534.0 491.7)" opacity="0.37" fill="#f68121"/>
<ellipse cx="-738.8" cy="-284.2" rx="6.9" ry="1.4" transform="rotate(-146 -738.8 -284.2)" opacity="0.42" fill="#fff5c8"/>
<ellipse cx="156.6" cy="-400.2" rx="1.3" ry="0.8" transform="rotate(-60 156.6 -400.2)" opacity="0.94" fill="#f68121"/>
<ellipse cx="622.0" cy="519.8" rx="3.4" ry="2.1" transform="rotate(32 622.0 519.8)" opacity="0.49" fill="#fff5c8"/>
<ellipse cx="625.0" cy="757.5" rx="1.6" ry="0.4" transform="rotate(42 625.0 757.5)" opacity="0.47" fill="#f68121"/>
<ellipse cx="397.4" cy="505.5" rx="2.8" ry="1.0" transform="rotate(55 397.4 505.5)" opacity="0.32" fill="#ffb748"/>
<ellipse cx="-10.1" cy="-697.7" rx="4.7" ry="1.4" transform="rotate(-89 -10.1 -697.7)" opacity="0.50" fill="#fff5c8"/>
<ellipse cx="327.3" cy="-100.2" rx="1.0" ry="0.7" transform="rotate(-5 327.3 -100.2)" opacity="0.95" fill="#ffb748"/>
<ellipse cx="-269.8" cy="653.7" rx="11.6" ry="2.3" transform="rotate(110 -269.8 653.7)" opacity="0.83" fill="#fff5c8"/>
<ellipse cx="-751.9" cy="-378.3" rx="4.8" ry="1.0" transform="rotate(-164 -751.9 -378.3)" opacity="0.83" fill="#fff5c8"/>
<ellipse cx="696.4" cy="451.6" rx="6.7" ry="1.7" transform="rotate(46 696.4 451.6)" opacity="0.48" fill="#fff5c8"/>
<ellipse cx="-617.6" cy="-255.2" rx="6.9" ry="1.3" transform="rotate(-168 -617.6 -255.2)" opacity="0.47" fill="#fff5c8"/>
<ellipse cx="-617.6" cy="754.2" rx="3.5" ry="1.0" transform="rotate(134 -617.6 754.2)" opacity="0.93" fill="#fff5c8"/>
<ellipse cx="258.7" cy="789.7" rx="9.5" ry="2.2" transform="rotate(80 258.7 789.7)" opacity="0.86" fill="#f68121"/>
<ellipse cx="-470.1" cy="-744.2" rx="2.7" ry="1.0" transform="rotate(-108 -470.1 -744.2)" opacity="0.72" fill="#ffb748"/>
<ellipse cx="778.1" cy="-540.2" rx="2.9" ry="1.9" transform="rotate(-48 778.1 -540.2)" opacity="0.41" fill="#fff5c8"/>
<ellipse cx="277.1" cy="-381.0" rx="9.0" ry="2.3" transform="rotate(-54 277.1 -381.0)" opacity="0.89" fill="#fff5c8"/>
<ellipse cx="-172.3" cy="162.2" rx="3.6" ry="1.4" transform="rotate(135 -172.3 162.2)" opacity="0.58" fill="#fff5c8"/>
<ellipse cx="413.6" cy="-739.4" rx="1.5" ry="0.7" transform="rotate(-69 413.6 -739.4)" opacity="0.70" fill="#fff5c8"/>
<ellipse cx="702.5" cy="284.0" rx="4.0" ry="1.2" transform="rotate(10 702.5 284.0)" opacity="0.46" fill="#ffb748"/>
<ellipse cx="-766.1" cy="-611.6" rx="4.0" ry="1.0" transform="rotate(-147 -766.1 -611.6)" opacity="0.68" fill="#fff5c8"/>
<ellipse cx="721.1" cy="480.6" rx="4.0" ry="2.0" transform="rotate(49 721.1 480.6)" opacity="0.73" fill="#ffb748"/>
<ellipse cx="-581.9" cy="-752.4" rx="8.4" ry="2.0" transform="rotate(-130 -581.9 -752.4)" opacity="0.38" fill="#ffb748"/>
<ellipse cx="156.2" cy="-713.1" rx="1.1" ry="0.5" transform="rotate(-72 156.2 -713.1)" opacity="0.34" fill="#f68121"/>
<ellipse cx="-414.3" cy="-267.7" rx="1.6" ry="0.4" transform="rotate(-151 -414.3 -267.7)" opacity="0.46" fill="#f68121"/>
<ellipse cx="-578.8" cy="-731.7" rx="1.8" ry="0.8" transform="rotate(-130 -578.8 -731.7)" opacity="0.52" fill="#f68121"/>
<ellipse cx="-204.9" cy="367.9" rx="10.6" ry="2.3" transform="rotate(124 -204.9 367.9)" opacity="0.70" fill="#ffb748"/>
<ellipse cx="-387.2" cy="-263.9" rx="5.1" ry="1.5" transform="rotate(-150 -387.2 -263.9)" opacity="0.90" fill="#fff5c8"/>
<ellipse cx="-9.1" cy="525.9" rx="2.0" ry="0.5" transform="rotate(82 -9.1 525.9)" opacity="0.41" fill="#f68121"/>
<ellipse cx="337.8" cy="155.0" rx="2.2" ry="0.5" transform="rotate(36 337.8 155.0)" opacity="0.36" fill="#fff5c8"/>
<ellipse cx="455.9" cy="167.3" rx="3.5" ry="1.5" transform="rotate(7 455.9 167.3)" opacity="0.63" fill="#ffb748"/>
<ellipse cx="-348.0" cy="305.5" rx="11.3" ry="2.3" transform="rotate(132 -348.0 305.5)" opacity="0.59" fill="#fff5c8"/>
<ellipse cx="-245.5" cy="165.5" rx="6.2" ry="2.3" transform="rotate(137 -245.5 165.5)" opacity="0.77" fill="#ffb748"/>
<ellipse cx="462.2" cy="-748.1" rx="3.1" ry="0.8" transform="rotate(-67 462.2 -748.1)" opacity="0.42" fill="#f68121"/>
<ellipse cx="669.2" cy="676.6" rx="3.3" ry="2.4" transform="rotate(30 669.2 676.6)" opacity="0.50" fill="#f68121"/>
<ellipse cx="40.1" cy="-696.3" rx="3.9" ry="1.5" transform="rotate(-97 40.1 -696.3)" opacity="0.44" fill="#f68121"/>
<ellipse cx="78.9" cy="303.7" rx="1.6" ry="0.5" transform="rotate(65 78.9 303.7)" opacity="0.37" fill="#f68121"/>
<ellipse cx="-281.1" cy="-257.0" rx="3.4" ry="0.9" transform="rotate(-149 -281.1 -257.0)" opacity="0.75" fill="#fff5c8"/>
<ellipse cx="162.9" cy="-791.8" rx="1.1" ry="0.5" transform="rotate(-74 162.9 -791.8)" opacity="0.84" fill="#f68121"/>
<ellipse cx="-225.1" cy="414.2" rx="5.0" ry="1.5" transform="rotate(111 -225.1 414.2)" opacity="0.74" fill="#fff5c8"/>
<ellipse cx="769.0" cy="797.3" rx="2.2" ry="1.6" transform="rotate(48 769.0 797.3)" opacity="0.98" fill="#ffb748"/>
<ellipse cx="732.3" cy="294.1" rx="9.5" ry="1.9" transform="rotate(20 732.3 294.1)" opacity="0.53" fill="#ffb748"/>
<ellipse cx="-543.2" cy="732.4" rx="8.7" ry="2.1" transform="rotate(128 -543.2 732.4)" opacity="0.73" fill="#ffb748"/>
<ellipse cx="-210.4" cy="261.8" rx="4.9" ry="1.0" transform="rotate(138 -210.4 261.8)" opacity="0.53" fill="#fff5c8"/>
<ellipse cx="-517.6" cy="-646.7" rx="3.5" ry="2.4" transform="rotate(-144 -517.6 -646.7)" opacity="0.91" fill="#fff5c8"/>
<ellipse cx="602.0" cy="293.8" rx="3.7" ry="0.7" transform="rotate(22 602.0 293.8)" opacity="0.75" fill="#ffb748"/>
<ellipse cx="-413.1" cy="-93.7" rx="4.6" ry="1.9" transform="rotate(-180 -413.1 -93.7)" opacity="0.85" fill="#fff5c8"/>
<ellipse cx="-504.5" cy="-149.8" rx="2.3" ry="1.2" transform="rotate(-158 -504.5 -149.8)" opacity="0.33" fill="#fff5c8"/>
<ellipse cx="759.8" cy="-250.9" rx="4.4" ry="1.1" transform="rotate(-33 759.8 -250.9)" opacity="0.55" fill="#ffb748"/>
<ellipse cx="698.9" cy="-107.6" rx="5.4" ry="1.9" transform="rotate(-21 698.9 -107.6)" opacity="0.57" fill="#fff5c8"/>
<ellipse cx="402.0" cy="-652.6" rx="1.1" ry="0.6" transform="rotate(-60 402.0 -652.6)" opacity="0.54" fill="#ffb748"/>
<ellipse cx="-291.6" cy="271.2" rx="6.3" ry="2.2" transform="rotate(149 -291.6 271.2)" opacity="0.37" fill="#ffb748"/>
<ellipse cx="609.8" cy="768.0" rx="8.6" ry="2.1" transform="rotate(50 609.8 768.0)" opacity="0.80" fill="#fff5c8"/>
<ellipse cx="121.4" cy="194.8" rx="5.6" ry="2.3" transform="rotate(53 121.4 194.8)" opacity="0.32" fill="#f68121"/>
<ellipse cx="501.8" cy="294.5" rx="7.2" ry="1.6" transform="rotate(22 501.8 294.5)" opacity="0.66" fill="#ffb748"/>
<ellipse cx="707.4" cy="542.9" rx="3.4" ry="1.3" transform="rotate(49 707.4 542.9)" opacity="0.82" fill="#fff5c8"/>
<ellipse cx="-574.3" cy="-224.2" rx="3.8" ry="0.9" transform="rotate(-157 -574.3 -224.2)" opacity="0.76" fill="#ffb748"/>
<ellipse cx="437.2" cy="466.5" rx="11.8" ry="2.4" transform="rotate(54 437.2 466.5)" opacity="0.54" fill="#f68121"/>
<ellipse cx="511.0" cy="713.6" rx="3.4" ry="2.4" transform="rotate(63 511.0 713.6)" opacity="0.60" fill="#f68121"/>
<ellipse cx="194.5" cy="-500.9" rx="3.4" ry="1.7" transform="rotate(-83 194.5 -500.9)" opacity="0.97" fill="#f68121"/>
<ellipse cx="-312.3" cy="-728.1" rx="9.0" ry="2.1" transform="rotate(-124 -312.3 -728.1)" opacity="0.87" fill="#ffb748"/>
<ellipse cx="119.0" cy="-361.8" rx="0.8" ry="0.5" transform="rotate(-74 119.0 -361.8)" opacity="0.81" fill="#f68121"/>
<ellipse cx="-538.9" cy="-486.0" rx="7.1" ry="2.1" transform="rotate(-147 -538.9 -486.0)" opacity="0.97" fill="#f68121"/>
<ellipse cx="-27.9" cy="-241.6" rx="5.6" ry="1.6" transform="rotate(-90 -27.9 -241.6)" opacity="0.94" fill="#ffb748"/>
<ellipse cx="256.2" cy="318.9" rx="3.9" ry="1.6" transform="rotate(38 256.2 318.9)" opacity="0.98" fill="#f68121"/>
<ellipse cx="-709.4" cy="447.4" rx="2.2" ry="0.5" transform="rotate(134 -709.4 447.4)" opacity="0.81" fill="#ffb748"/>
<ellipse cx="-687.9" cy="560.8" rx="8.1" ry="1.7" transform="rotate(151 -687.9 560.8)" opacity="0.81" fill="#ffb748"/>
<ellipse cx="326.1" cy="-115.2" rx="10.2" ry="2.1" transform="rotate(-31 326.1 -115.2)" opacity="0.40" fill="#fff5c8"/>
<ellipse cx="-94.0" cy="714.1" rx="5.9" ry="1.3" transform="rotate(90 -94.0 714.1)" opacity="0.70" fill="#ffb748"/>
<ellipse cx="-162.8" cy="101.8" rx="5.4" ry="2.2" transform="rotate(161 -162.8 101.8)" opacity="0.87" fill="#fff5c8"/>
<ellipse cx="21.3" cy="-499.2" rx="4.5" ry="2.3" transform="rotate(-79 21.3 -499.2)" opacity="0.76" fill="#fff5c8"/>
<ellipse cx="241.2" cy="180.9" rx="3.7" ry="0.8" transform="rotate(38 241.2 180.9)" opacity="0.35" fill="#ffb748"/>
<ellipse cx="279.0" cy="235.4" rx="0.9" ry="0.4" transform="rotate(31 279.0 235.4)" opacity="0.83" fill="#fff5c8"/>
<ellipse cx="498.4" cy="131.3" rx="4.6" ry="0.9" transform="rotate(-0 498.4 131.3)" opacity="0.58" fill="#f68121"/>
<ellipse cx="493.9" cy="377.7" rx="6.7" ry="1.6" transform="rotate(51 493.9 377.7)" opacity="0.82" fill="#ffb748"/>
<ellipse cx="742.5" cy="-536.1" rx="5.1" ry="1.9" transform="rotate(-50 742.5 -536.1)" opacity="0.45" fill="#f68121"/>
<ellipse cx="61.6" cy="707.5" rx="3.9" ry="1.0" transform="rotate(94 61.6 707.5)" opacity="0.70" fill="#ffb748"/>
<ellipse cx="-275.3" cy="661.8" rx="7.7" ry="1.8" transform="rotate(122 -275.3 661.8)" opacity="0.64" fill="#ffb748"/>
<ellipse cx="-554.2" cy="335.5" rx="2.8" ry="0.9" transform="rotate(163 -554.2 335.5)" opacity="0.72" fill="#f68121"/>
<ellipse cx="-17.8" cy="743.8" rx="1.6" ry="0.6" transform="rotate(93 -17.8 743.8)" opacity="0.72" fill="#f68121"/>
<ellipse cx="-785.4" cy="-187.1" rx="8.8" ry="2.2" transform="rotate(-167 -785.4 -187.1)" opacity="0.32" fill="#fff5c8"/>
<ellipse cx="203.1" cy="-161.8" rx="2.3" ry="0.7" transform="rotate(-33 203.1 -161.8)" opacity="0.51" fill="#ffb748"/>
<ellipse cx="-265.9" cy="-468.7" rx="7.2" ry="1.7" transform="rotate(-117 -265.9 -468.7)" opacity="0.84" fill="#f68121"/>
<ellipse cx="-494.1" cy="519.0" rx="1.5" ry="0.4" transform="rotate(126 -494.1 519.0)" opacity="0.84" fill="#fff5c8"/>
<ellipse cx="-597.2" cy="-717.5" rx="5.6" ry="1.9" transform="rotate(-134 -597.2 -717.5)" opacity="0.54" fill="#ffb748"/>
<ellipse cx="-163.1" cy="-756.8" rx="3.5" ry="1.9" transform="rotate(-105 -163.1 -756.8)" opacity="0.48" fill="#fff5c8"/>
<ellipse cx="349.3" cy="684.2" rx="3.5" ry="1.3" transform="rotate(72 349.3 684.2)" opacity="0.37" fill="#fff5c8"/>
<ellipse cx="-563.0" cy="197.3" rx="6.3" ry="1.4" transform="rotate(148 -563.0 197.3)" opacity="0.77" fill="#f68121"/>
<ellipse cx="-737.9" cy="293.8" rx="4.1" ry="1.0" transform="rotate(173 -737.9 293.8)" opacity="0.30" fill="#ffb748"/>
<ellipse cx="-367.6" cy="-533.1" rx="10.5" ry="2.1" transform="rotate(-136 -367.6 -533.1)" opacity="0.95" fill="#ffb748"/>
<ellipse cx="89.1" cy="674.2" rx="9.9" ry="2.1" transform="rotate(86 89.1 674.2)" opacity="0.48" fill="#f68121"/>
<ellipse cx="629.0" cy="646.9" rx="6.2" ry="1.3" transform="rotate(57 629.0 646.9)" opacity="0.48" fill="#ffb748"/>
<ellipse cx="-180.7" cy="-704.5" rx="4.9" ry="1.6" transform="rotate(-111 -180.7 -704.5)" opacity="0.37" fill="#f68121"/>
<ellipse cx="161.5" cy="-145.2" rx="9.7" ry="1.9" transform="rotate(-44 161.5 -145.2)" opacity="0.63" fill="#f68121"/>
<ellipse cx="-83.5" cy="609.6" rx="3.4" ry="0.7" transform="rotate(98 -83.5 609.6)" opacity="0.50" fill="#ffb748"/>
<ellipse cx="600.1" cy="284.8" rx="2.1" ry="0.5" transform="rotate(28 600.1 284.8)" opacity="0.81" fill="#f68121"/>
<ellipse cx="317.3" cy="-326.8" rx="7.1" ry="1.7" transform="rotate(-34 317.3 -326.8)" opacity="0.57" fill="#f68121"/>
<ellipse cx="-701.6" cy="454.3" rx="4.6" ry="1.3" transform="rotate(157 -701.6 454.3)" opacity="0.40" fill="#fff5c8"/>
<ellipse cx="175.8" cy="157.4" rx="12.1" ry="2.4" transform="rotate(39 175.8 157.4)" opacity="0.61" fill="#f68121"/>
<ellipse cx="-133.9" cy="-528.0" rx="4.0" ry="1.8" transform="rotate(-108 -133.9 -528.0)" opacity="0.50" fill="#ffb748"/>
<ellipse cx="398.7" cy="620.5" rx="4.6" ry="0.9" transform="rotate(48 398.7 620.5)" opacity="0.37" fill="#ffb748"/>
<ellipse cx="147.5" cy="-700.0" rx="3.3" ry="2.4" transform="rotate(-84 147.5 -700.0)" opacity="0.53" fill="#f68121"/>
<ellipse cx="709.2" cy="-674.4" rx="4.5" ry="1.4" transform="rotate(-54 709.2 -674.4)" opacity="0.54" fill="#ffb748"/></svg>
<div id="flare"></div><svg id="insignia" role="img" aria-label="Dragon Ball Z Battleverse" viewBox="-510 -122 1020 244" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="steel" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".28" stop-color="#d9efff"/><stop offset=".485" stop-color="#98b3cb"/><stop offset=".5" stop-color="#445775"/><stop offset=".69" stop-color="#92abc2"/><stop offset=".92" stop-color="#f2fcff"/><stop offset="1" stop-color="#a0bedf"/></linearGradient>
<linearGradient id="rim" x2="0" y2="1"><stop stop-color="white"/><stop offset=".51" stop-color="#c6c7ed"/><stop offset="1" stop-color="white"/></linearGradient>
<linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fffacc"/><stop offset=".4" stop-color="#ffd653"/><stop offset=".52" stop-color="#ffa51c"/><stop offset=".85" stop-color="#ffbe33"/><stop offset="1" stop-color="#ff7213"/></linearGradient>
<linearGradient id="ruby" x2="0" y2="1"><stop stop-color="#ff8373"/><stop offset=".36" stop-color="#fe2321"/><stop offset=".65" stop-color="#a80019"/><stop offset="1" stop-color="#ff3628"/></linearGradient>
<linearGradient id="sheen"><stop stop-color="white" stop-opacity="0"/><stop offset=".46" stop-color="white" stop-opacity=".82"/><stop offset=".56" stop-color="white" stop-opacity=".95"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<linearGradient id="blade"><stop stop-color="#ff6f01" stop-opacity="0"/><stop offset=".8" stop-color="#ffc362"/><stop offset="1" stop-color="#fff1ae"/></linearGradient>
<g id="plate" transform="translate(-481.0 -11) skewX(-12)">
<path transform="translate(0)" d="M0 0H72L87 15V39L77 49L87 59V85L72 100H0ZM24 20V40H60L63 37V23L60 20ZM24 60V80H60L63 77V63L60 60Z"/>
<path transform="translate(93)" d="M0 100L26 0H69L95 100H69L64 78H30L25 100ZM35 58H59L50 20H44Z"/>
<path transform="translate(194)" d="M0 0H84V22H55V100H29V22H0Z"/>
<path transform="translate(284)" d="M0 0H84V22H55V100H29V22H0Z"/>
<path transform="translate(374)" d="M0 0H26V77H75V100H0Z"/>
<path transform="translate(455)" d="M0 0H77L72 21H25V39H69V60H25V79H77L72 100H0Z"/>
<path transform="translate(538)" d="M0 0H27L44 76H50L67 0H94L68 100H26Z"/>
<path transform="translate(638)" d="M0 0H77L72 21H25V39H69V60H25V79H77L72 100H0Z"/>
<path transform="translate(721)" d="M0 0H72L87 15V52L72 67H68L91 100H61L39 68H25V100H0ZM25 21V47H58L62 43V25L58 21Z"/>
<path transform="translate(816)" d="M15 0H83L77 22H28L25 25V36L28 39H68L83 54V85L68 100H0L6 78H55L58 75V64L55 61H15L0 46V15Z"/>
<path transform="translate(905)" d="M0 0H77L72 21H25V39H69V60H25V79H77L72 100H0Z"/></g>
<g id="upper" transform="translate(-277.2 -79) scale(.48) skewX(-12)">
<path transform="translate(0)" d="M0 0H64L87 23V77L64 100H0ZM25 22V78H53L62 69V31L53 22Z"/>
<path transform="translate(96)" d="M0 0H72L87 15V52L72 67H68L91 100H61L39 68H25V100H0ZM25 21V47H58L62 43V25L58 21Z"/>
<path transform="translate(194)" d="M0 100L26 0H69L95 100H69L64 78H30L25 100ZM35 58H59L50 20H44Z"/>
<path transform="translate(298)" d="M16 0H86L80 22H30L25 27V73L30 78H62V61H43V41H86V100H16L0 84V16Z"/>
<path transform="translate(393)" d="M0 50A50 50 0 1 1 100 50A50 50 0 1 1 0 50Z"/>
<path transform="translate(502)" d="M0 100V0H26L65 58V0H90V100H65L25 42V100Z"/>
<path transform="translate(643)" d="M0 0H72L87 15V39L77 49L87 59V85L72 100H0ZM24 20V40H60L63 37V23L60 20ZM24 60V80H60L63 77V63L60 60Z"/>
<path transform="translate(739)" d="M0 100L26 0H69L95 100H69L64 78H30L25 100ZM35 58H59L50 20H44Z"/>
<path transform="translate(843)" d="M0 0H26V77H75V100H0Z"/>
<path transform="translate(927)" d="M0 0H26V77H75V100H0Z"/></g>
<path id="crimson" d="M214.76 -82 l 75 -16 -53 54 36 -4 -14 20 -66 4 51 -50 -40 13Z"/>
<path id="wings" fill="url(#blade)" d="M-471 -48L-286 -51L-291 -45Z M-378 -40L-294 -42L-298 -39Z"/>
<mask id="glint"><g fill="white" fill-rule="evenodd"><use href="#plate"/><use href="#upper"/><use href="#crimson"/></g></mask>
</defs>
<use href="#wings"/><use href="#wings" transform="scale(-1 1)"/>
<g stroke-linejoin="round" fill-rule="evenodd">
 <use href="#upper" transform="translate(0 6)" stroke="#020310" stroke-width="10" fill="#050715"/>
 <use href="#upper" transform="translate(0 4)" stroke="#a65722" stroke-width="4" fill="#492513"/>
 <use href="#upper" stroke="#492513" stroke-width="6" fill="#492513"/>
 <use href="#upper" stroke="#ffe08b" stroke-width="3.4" fill="url(#gold)"/>
 <use href="#upper" stroke="url(#rim)" stroke-width="1" fill="url(#gold)"/></g>
<polygon transform="translate(-277.2 -79) scale(.48) skewX(-12)" points="443.00,16.00 451.99,37.62 475.34,39.49 457.55,54.73 462.98,77.51 443.00,65.30 423.02,77.51 428.45,54.73 410.66,39.49 434.01,37.62" fill="#cb2016"/>
<g stroke-linejoin="round" fill-rule="evenodd">
 <use href="#crimson" transform="translate(0 6)" stroke="#020310" stroke-width="10" fill="#050715"/>
 <use href="#crimson" transform="translate(0 4)" stroke="#a10910" stroke-width="4" fill="#370714"/>
 <use href="#crimson" stroke="#370714" stroke-width="6" fill="#370714"/>
 <use href="#crimson" stroke="#ffb342" stroke-width="3.4" fill="url(#ruby)"/>
 <use href="#crimson" stroke="url(#rim)" stroke-width="1" fill="url(#ruby)"/></g>
<g stroke-linejoin="round" fill-rule="evenodd">
 <use href="#plate" transform="translate(0 6)" stroke="#020310" stroke-width="10" fill="#050715"/>
 <use href="#plate" transform="translate(0 4)" stroke="#698099" stroke-width="4" fill="#162339"/>
 <use href="#plate" stroke="#162339" stroke-width="6" fill="#162339"/>
 <use href="#plate" stroke="#b3d5ec" stroke-width="3.4" fill="url(#steel)"/>
 <use href="#plate" stroke="url(#rim)" stroke-width="1" fill="url(#steel)"/></g>
<g mask="url(#glint)"><g id="streak">
<path d="M-102 110L-16 -114H118L32 110Z" fill="url(#sheen)"/></g></g>
</svg><div id="pulse"></div></div><div class="transport"><button id="toggle">PLAY</button><time>0:00 / 0:44</time><button id="skip">SKIP INTRO →</button><div class="progress" aria-hidden="true"></div></div>
</section>`);
  const f = document.getElementById("film");
  const begin = f.querySelector("#begin");
  const v = f.querySelector("video");
  const canvas = f.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const toggle = f.querySelector("#toggle");
  const time = f.querySelector("time");
  const progress = f.querySelector(".progress");
  const notice = f.querySelector("#notice");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let previous, ambientTimer, stallTimer, closing = false;

  const impact=f.querySelector('#impact'),skip=f.querySelector('#skip');
let animations=[], videoFrame=null;
function track(id,frames,opts={}){
 const a=impact.querySelector('#'+id).animate(frames,{duration:4700,fill:'both',...opts});
 animations.push(a);return a;
}
function resetImpact(){
 if(videoFrame!==null)v.cancelVideoFrameCallback?.(videoFrame);
 videoFrame=null;
 animations.forEach(a=>a.cancel());animations=[];
 f.classList.remove('coda');impact.hidden=true;skip.textContent='SKIP INTRO →';
}
function showImpact(){
 if(closing||f.hidden||f.classList.contains('coda'))return;
 f.classList.add('coda');impact.hidden=false;skip.textContent='ENTER →';
 if(document.activeElement===toggle)skip.focus({preventScroll:true});
 const still=reduce.matches || root.classList.contains("motion-off");
 const title=track('insignia',still?[{opacity:0},{opacity:1,offset:.15},{opacity:1}]:[
  {opacity:0,transform:'scale(3.05)',offset:0},
  {opacity:0,transform:'scale(2.95)',offset:.037,easing:'cubic-bezier(.12,.46,.32,1)'},
  {opacity:1,transform:'scale(1.19)',offset:.32,easing:'cubic-bezier(.23,.57,.39,1)'},
  {opacity:1,transform:'scale(1.022)',offset:.79,easing:'ease-out'},
  {opacity:1,transform:'scale(1)'}],{duration:still?2400:4700});
 track('pulse',still?[{opacity:0},{opacity:0}]:[
  {transform:'scale(.05)',opacity:.4},{transform:'scale(1.6)',opacity:1,offset:.24},
  {transform:'scale(2.4)',opacity:0}],{duration:690});
 track('streak',[{transform:'translateX(-640px)'},{transform:'translateX(640px)'}],{duration:still?0:1250,delay:still?0:2260,easing:'ease-in-out'});
 if(!still){
  track('ink',[{opacity:0},{opacity:1}],{duration:860,easing:'ease-out'});
  track('clash',[{transform:'scale(1.03)',opacity:1},{transform:'scale(1.32) translateY(-6%)',opacity:.8,offset:.26},{transform:'scale(1.13) translateY(-6%)',opacity:.87}],{easing:'ease-out'});
  track('cinders',[{transform:'scale(.26)',opacity:0},{transform:'scale(.86)',opacity:1,offset:.16},{transform:'scale(1.25)',opacity:.68}],{easing:'cubic-bezier(.19,.66,.52,1)'});
  track('flare',[{opacity:0},{opacity:1,offset:.3},{opacity:.65}],{delay:570,duration:3800});
 }
 title.finished.then(finish,()=>{});
}


  // Frame 1318 is the contact frame. Two black frames follow in the source.
  function awaitImpact() {
    if (!v.requestVideoFrameCallback) return; // ended also triggers the reveal
    const next = (_, frame) => {
      if (closing || f.hidden || !impact.hidden) return;
      if (frame.mediaTime >= 43.92) return showImpact();
      videoFrame = v.requestVideoFrameCallback(next);
    };
    videoFrame = v.requestVideoFrameCallback(next);
  }
  // The last second of audio overlaps the logo. Follow the playback clock
  // if the browser skips the last video frame or lacks frame callbacks.
  let clockFrame;
  function checkClash() {
    if (f.hidden || closing || !impact.hidden || v.paused) return;
    if (v.currentTime >= 43.93) showImpact();
    else clockFrame = requestAnimationFrame(checkClash);
  }
  function update() {
    const seconds = Math.min(44, v.currentTime);
    if (seconds >= 43 && impact.hidden) {
      cancelAnimationFrame(clockFrame);
      checkClash();
    }
    time.textContent = "0:" + String(Math.floor(seconds)).padStart(2, "0") + " / 0:44";
    progress.style.transform = "scaleX(" + Math.min(1, seconds / 44) + ")";
  }
  function ambient() {
    if (ctx && !document.hidden && impact.hidden && v.readyState >= 2)
      ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
  }
  function finish() {
    if (f.hidden || closing) return;
    closing = true;
    cancelAnimationFrame(clockFrame);
    clearTimeout(stallTimer);
    clearInterval(ambientTimer);
    v.pause();
    v.muted = true;
    document.documentElement.classList.remove("intro-active");
    function exit() {
      f.hidden = true;
      resetImpact();
      v.removeAttribute("src");
      v.load(); // release decoder and cancel pending range requests after a skip
      root.inert = false;
      closing = false;
      (previous || root.querySelector(".nav.active"))?.focus({preventScroll: true});
    }
    if (reduce.matches) exit();
    else f.animate([{opacity: 1}, {opacity: 0}], {duration: 360, easing: "ease-out"}).finished.then(exit, exit);
  }
  // Allow a failed or stalled stream to fall through to the actual dashboard.
  function waiting() {
    clearTimeout(stallTimer);
    if (closing || f.hidden || !impact.hidden) return;
    notice.textContent = "Loading intro…";
    notice.hidden = false;
    stallTimer = setTimeout(() => {
      if (impact.hidden && !v.paused && v.readyState < 3) finish();
    }, 10000);
  }
  function attempt() {
    waiting();
    v.play().catch(error => {
      if (closing || f.hidden || error.name === "AbortError") return;
      clearTimeout(stallTimer);
      if (error.name !== "NotAllowedError") return finish();
      notice.textContent = "Press Play to start the intro.";
      notice.hidden = false;
    });
  }
  function pausePlay() {
    if (closing || !impact.hidden) return;
    if (f.classList.contains("ready")) return startFilm();
    if (v.paused) attempt();
    else v.pause();
  }
  v.onplaying = () => {
    clearTimeout(stallTimer);
    notice.hidden = true;
    toggle.textContent = "PAUSE";
    clearInterval(ambientTimer);
    if (!reduce.matches && !root.classList.contains("motion-off"))
      ambientTimer = setInterval(ambient, 100);
  };
  v.onpause = () => {
    clearTimeout(stallTimer);
    clearInterval(ambientTimer);
    notice.hidden = true;
    toggle.textContent = "PLAY";
  };
  v.onwaiting = waiting;
  v.ontimeupdate = update;
  v.onended = showImpact;
  v.onerror = finish;
  v.onclick = toggle.onclick = pausePlay;
  skip.onclick = finish;
  document.addEventListener("keydown", e => {
    if (f.hidden || closing) return;
    if (e.key === "Escape" || (!impact.hidden && ["Space", "Enter"].includes(e.code))) {
      e.preventDefault();
      e.stopImmediatePropagation();
      finish();
    } else if (e.code === "Space" && e.target.tagName !== "BUTTON") {
      e.preventDefault();
      e.stopImmediatePropagation();
      pausePlay();
    }
  }, true);
  function startFilm() {
    if (closing || f.hidden) return;
    f.classList.remove("ready");
    v.muted = false;
    v.src = "assets/impact.mp4?v=2";
    update();
    awaitImpact();
    toggle.focus({preventScroll: true});
    attempt();
  }
  begin.onclick = startFilm;
  window.playIntro = (event) => {
    if (closing || !f.hidden) return;
    previous = event?.currentTarget || null;
    root.inert = true;
    document.documentElement.classList.add("intro-active");
    f.hidden = false;
    // Replay is already a user gesture, so it needs no second prompt.
    if (previous) return startFilm();
    f.classList.add("ready");
    begin.focus({preventScroll: true});
  };
  window.playIntro();
})();
