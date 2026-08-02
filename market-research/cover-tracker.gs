/**
 * Phone Cover Order Tracker — Seoni / Jabalpur
 * Initial inventory target: 1,100 covers across 74 phone models.
 *
 * Each row tracks two separate things for one phone model:
 *   COVERS ORDERED — how many cover units you have bought      (vs a MAX)
 *   COVER DESIGNS  — how many different designs you bought for it
 *
 * SETUP
 *   1. Open a blank Google Sheet.
 *   2. Extensions > Apps Script. Delete anything there, paste this whole file.
 *   3. Save, then Run > setup. Authorize when prompted (one time).
 *   4. Return to the sheet and reload once so the "Tracker" menu appears.
 *
 * USE
 *   Tick a "+" box  -> adds 1 to that counter, the box clears itself.
 *   Tick a "−" box  -> takes 1 off, never below zero.
 *   Bulk entry      -> type a number straight into QTY or the designs column.
 *   Tracker menu    -> hide finished models, reset counts, rebuild.
 */

var SHEET_NAME = 'Cover Tracker';
var TARGET = 1100;

var COL = {
  MODEL: 1, MAX: 2, QTY: 3, QMINUS: 4, QPLUS: 5, LEFT: 6, BAR: 7,
  DSGN: 8, DMINUS: 9, DPLUS: 10, FLAG: 11
};
var FIRST_DATA_ROW = 7;
var HEAD_GROUP_ROW = 5;
var HEAD_COL_ROW = 6;

/* palette */
var INK      = '#131822';
var INK2     = '#4E5969';
var INK3     = '#8A94A6';
var PAPER    = '#FFFFFF';
var HAIRLINE = '#E4E9F0';
var RULE     = '#C9D3E0';
var OK_FG    = '#1B6553';
var OK_BG    = '#E0EFEA';
var WARN_FG  = '#A84A15';
var WARN_BG  = '#F7EADF';
var PLUS_BG  = '#EAF4EF';
var MINUS_BG = '#FBF0E8';
var DSGN_BG  = '#F6F4FB';
var DSGN_FG  = '#5B3E86';

/* fonts available to Google Sheets */
var F_DISPLAY = 'Oswald';
var F_BODY    = 'Roboto';
var F_DATA    = 'Roboto Mono';

/**
 * [brand, accent, tint, [[model, max covers], ...]]
 * Quantities allocated from local sales share; they sum to exactly 1,100.
 */
var DATA = [
  ['XIAOMI / REDMI', '#FF6900', '#FFEEE0', [
    ['Redmi 14C', 38], ['Redmi 15C', 33],
    ['Redmi 13C', 26], ['Redmi 12', 18], ['Redmi 12C', 17],
    ['Redmi Note 14', 20], ['Redmi Note 13', 17], ['Redmi Note 14 SE', 13],
    ['Redmi Note 12', 11],
    ['Redmi A4 5G', 28], ['Redmi A5', 22],
    ['Redmi 9A', 13], ['Redmi 10', 9], ['Redmi 9', 8]
  ]],
  ['VIVO', '#415FFF', '#E6EAFF', [
    ['vivo Y29 5G', 30], ['vivo Y39 5G', 22], ['vivo Y28 5G', 19],
    ['vivo Y19e', 24], ['vivo Y18', 20], ['vivo Y18e', 17],
    ['vivo Y16', 12], ['vivo Y21', 11], ['vivo Y20', 10],
    ['vivo Y33s', 9], ['vivo Y22', 8],
    ['vivo T4x 5G', 22], ['vivo T3x 5G', 18]
  ]],
  ['SAMSUNG', '#1428A0', '#E3E6F5', [
    ['Galaxy A17 5G', 38], ['Galaxy A16 5G', 33],
    ['Galaxy A15 5G', 33], ['Galaxy A14 5G', 28],
    ['Galaxy M16 5G', 15], ['Galaxy F16 5G', 13], ['Galaxy M14 5G', 12],
    ['Galaxy A07 5G', 16], ['Galaxy A06', 14],
    ['Galaxy A13', 11], ['Galaxy A12', 9]
  ]],
  ['REALME', '#E0A800', '#FFF6DC', [
    ['realme C75 5G', 16], ['realme C71', 14], ['Narzo 80 Lite', 11],
    ['realme C65', 9], ['realme C55', 8], ['realme C53', 7], ['Narzo N5x', 6]
  ]],
  ['OPPO', '#0B9C4A', '#E0F2E8', [
    ['OPPO A5x 5G', 16], ['OPPO K13x 5G', 13], ['OPPO A3x', 12],
    ['OPPO A38', 9], ['OPPO A17', 8], ['OPPO A58', 7], ['OPPO A79', 6]
  ]],
  ['MIXED / WALK-INS', '#8C93A3', '#EEF0F3', [
    ['Lava / new launches / odd requests', 51]
  ]],
  ['TRANSSION', '#E8632A', '#FCEAE2', [
    ['itel A90', 15], ['Tecno Spark 40', 13], ['Infinix Smart 10', 12]
  ]],
  ['POCO', '#7B2FBF', '#F0E6F8', [
    ['POCO M7 Pro 5G', 9], ['POCO M7', 8], ['POCO C75', 7], ['POCO M6', 6]
  ]],
  ['MOTOROLA', '#005B8F', '#E0EBF2', [
    ['Moto G45 5G', 11], ['Moto G57', 10], ['Moto G85 5G', 9]
  ]],
  ['APPLE', '#4A4A4A', '#ECECEC', [
    ['iPhone 13', 12], ['iPhone 12', 11], ['iPhone 11', 10],
    ['iPhone 15', 9], ['iPhone 16', 9], ['iPhone 14', 9], ['iPhone 17', 8],
    ['iPhone 16e', 6], ['iPhone 14 Plus', 6],
    ['iPhone 13 Pro', 5], ['iPhone 14 Pro', 5]
  ]]
];

/**
 * Suggested spread of distinct designs for a given cover quantity.
 * Shown as a cell note so it costs no column width.
 */
function suggestDesigns(max) {
  if (max <= 6) return '2-3';
  if (max <= 12) return '3-4';
  if (max <= 20) return '4-6';
  if (max <= 30) return '5-7';
  return '6-9';
}

function barFormula(row) {
  return '=IFERROR(REPT("█",ROUND(MIN(C' + row + '/B' + row + ',1)*6))' +
         '&REPT("░",6-ROUND(MIN(C' + row + '/B' + row + ',1)*6)),"")';
}

/* ------------------------------------------------------------------ build */

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var old = ss.getSheetByName(SHEET_NAME);
  if (old) ss.deleteSheet(old);
  var sh = ss.insertSheet(SHEET_NAME, 0);
  sh.setHiddenGridlines(true);

  /* ---- body ---- */
  var rows = [], brands = [], dataRows = [], r = FIRST_DATA_ROW;

  for (var b = 0; b < DATA.length; b++) {
    var models = DATA[b][3];
    var start = r + 1, end = r + models.length;

    rows.push([DATA[b][0],
               '=SUM(B' + start + ':B' + end + ')',
               '=SUM(C' + start + ':C' + end + ')',
               '', '',
               '=B' + r + '-C' + r,
               barFormula(r),
               '=SUM(H' + start + ':H' + end + ')',
               '', '']);
    brands.push({ row: r, accent: DATA[b][1], tint: DATA[b][2] });
    r++;

    for (var m = 0; m < models.length; m++) {
      rows.push([models[m][0], models[m][1], 0, false, false,
                 '=B' + r + '-C' + r, barFormula(r), 0, false, false]);
      dataRows.push({ row: r, max: models[m][1] });
      r++;
    }
  }
  var lastRow = r - 1;
  sh.getRange(FIRST_DATA_ROW, 1, rows.length, 10).setValues(rows);

  var sumQty = brands.map(function (x) { return 'C' + x.row; }).join('+');
  var sumDsgn = brands.map(function (x) { return 'H' + x.row; }).join('+');

  /* ---- masthead ---- */
  sh.getRange('A1:J1').merge()
    .setValue('  COVER ORDER TRACKER')
    .setFontFamily(F_DISPLAY).setFontSize(14).setFontColor('#FFFFFF')
    .setBackground(INK).setVerticalAlignment('middle');

  sh.getRange('A2:F2').merge()
    .setFormula('="ORDERED   "&TEXT(' + sumQty + ',"0")&"  /  ' + TARGET + '"')
    .setFontFamily(F_DATA).setFontSize(11).setFontColor(INK)
    .setVerticalAlignment('middle').setHorizontalAlignment('left');

  sh.getRange('G2:J2').merge()
    .setFormula('="LEFT  "&TEXT(' + TARGET + '-(' + sumQty + '),"0")')
    .setFontFamily(F_DATA).setFontSize(11).setFontColor(WARN_FG)
    .setHorizontalAlignment('right').setVerticalAlignment('middle');

  sh.getRange('A3:F3').merge()
    .setFormula('=REPT("█",ROUND((' + sumQty + ')/' + TARGET + '*22))' +
                '&REPT("░",22-ROUND((' + sumQty + ')/' + TARGET + '*22))' +
                '&"  "&TEXT((' + sumQty + ')/' + TARGET + ',"0%")')
    .setFontFamily(F_DATA).setFontSize(9).setFontColor(OK_FG)
    .setVerticalAlignment('middle').setHorizontalAlignment('left');

  sh.getRange('G3:J3').merge()
    .setFormula('="DESIGNS  "&TEXT(' + sumDsgn + ',"0")')
    .setFontFamily(F_DATA).setFontSize(9).setFontColor(DSGN_FG)
    .setHorizontalAlignment('right').setVerticalAlignment('middle');

  sh.getRange('A2:J3').setBackground('#F4F6FA');
  sh.getRange('A4:J4').setBackground(PAPER);

  /* ---- two-tier header ---- */
  sh.getRange(HEAD_GROUP_ROW, COL.MAX, 1, 6).merge()
    .setValue('COVERS ORDERED')
    .setBackground('#EDF1F7').setFontColor(INK2);
  sh.getRange(HEAD_GROUP_ROW, COL.DSGN, 1, 3).merge()
    .setValue('COVER DESIGNS')
    .setBackground(DSGN_BG).setFontColor(DSGN_FG);
  sh.getRange(HEAD_GROUP_ROW, 1, 1, 10)
    .setFontFamily(F_DATA).setFontSize(7).setFontWeight('bold')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sh.getRange(HEAD_GROUP_ROW, COL.MODEL).setBackground(PAPER);

  sh.getRange(HEAD_COL_ROW, 1, 1, 10)
    .setValues([['MODEL', 'MAX', 'QTY', '−', '+', 'LEFT', 'PROGRESS',
                 'N', '−', '+']])
    .setFontFamily(F_DATA).setFontSize(7).setFontColor(INK3)
    .setBackground(PAPER)
    .setBorder(null, null, true, null, null, null, RULE,
               SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.getRange(HEAD_COL_ROW, 2, 1, 9).setHorizontalAlignment('center');
  sh.getRange(HEAD_COL_ROW, COL.QMINUS).setFontColor(WARN_FG).setFontWeight('bold');
  sh.getRange(HEAD_COL_ROW, COL.QPLUS).setFontColor(OK_FG).setFontWeight('bold');
  sh.getRange(HEAD_COL_ROW, COL.DMINUS).setFontColor(WARN_FG).setFontWeight('bold');
  sh.getRange(HEAD_COL_ROW, COL.DPLUS).setFontColor(OK_FG).setFontWeight('bold');

  /* ---- type ---- */
  sh.getRange(FIRST_DATA_ROW, 1, rows.length, 1)
    .setFontFamily(F_BODY).setFontSize(9).setFontColor(INK);
  sh.getRange(FIRST_DATA_ROW, 2, rows.length, 9)
    .setFontFamily(F_DATA).setFontSize(9).setHorizontalAlignment('center');
  sh.getRange(FIRST_DATA_ROW, COL.BAR, rows.length, 1)
    .setFontSize(8).setFontColor('#9AA6B6').setHorizontalAlignment('left');
  sh.getRange(FIRST_DATA_ROW, COL.MAX, rows.length, 1).setFontColor(INK3);
  sh.getRange(FIRST_DATA_ROW, COL.LEFT, rows.length, 1).setFontColor(INK2);
  sh.getRange(FIRST_DATA_ROW, COL.DSGN, rows.length, 1)
    .setFontColor(DSGN_FG).setBackground(DSGN_BG);

  /* ---- button column tints ---- */
  sh.getRange(FIRST_DATA_ROW, COL.QMINUS, rows.length, 1).setBackground(MINUS_BG);
  sh.getRange(FIRST_DATA_ROW, COL.QPLUS, rows.length, 1).setBackground(PLUS_BG);
  sh.getRange(FIRST_DATA_ROW, COL.DMINUS, rows.length, 1).setBackground(MINUS_BG);
  sh.getRange(FIRST_DATA_ROW, COL.DPLUS, rows.length, 1).setBackground(PLUS_BG);

  /* ---- brand bands ---- */
  for (var i = 0; i < brands.length; i++) {
    var br = brands[i].row;
    sh.getRange(br, 1, 1, 10)
      .setBackground(brands[i].tint)
      .setBorder(true, null, true, null, null, null, RULE,
                 SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(br, 1)
      .setFontFamily(F_DISPLAY).setFontSize(10).setFontColor(INK)
      .setBorder(null, true, null, null, null, null, brands[i].accent,
                 SpreadsheetApp.BorderStyle.SOLID_THICK);
    sh.getRange(br, COL.MAX, 1, 2).setFontColor(INK).setFontWeight('bold');
    sh.getRange(br, COL.LEFT).setFontColor(INK).setFontWeight('bold');
    sh.getRange(br, COL.DSGN).setFontColor(DSGN_FG).setFontWeight('bold');
    sh.getRange(br, COL.BAR).setFontColor(brands[i].accent);
  }

  /* ---- controls ---- */
  for (var j = 0; j < dataRows.length; j++) {
    var dr = dataRows[j].row;
    sh.getRange(dr, COL.QMINUS).insertCheckboxes();
    sh.getRange(dr, COL.QPLUS).insertCheckboxes();
    sh.getRange(dr, COL.DMINUS).insertCheckboxes();
    sh.getRange(dr, COL.DPLUS).insertCheckboxes();
    sh.getRange(dr, COL.FLAG).setValue('D');
    sh.getRange(dr, COL.DSGN)
      .setNote('Different cover designs bought for this phone.\n' +
               'Suggested spread: ' + suggestDesigns(dataRows[j].max) +
               ' designs across ' + dataRows[j].max + ' covers.');
  }
  sh.hideColumns(COL.FLAG);

  /* ---- state colours on QTY ---- */
  var qtyRange = sh.getRange(FIRST_DATA_ROW, COL.QTY, rows.length, 1);
  var over = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND($K' + FIRST_DATA_ROW + '="D",$C' +
      FIRST_DATA_ROW + '>$B' + FIRST_DATA_ROW + ')')
    .setBackground(WARN_BG).setFontColor(WARN_FG).setBold(true)
    .setRanges([qtyRange]).build();
  var done = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND($K' + FIRST_DATA_ROW + '="D",$C' +
      FIRST_DATA_ROW + '>=$B' + FIRST_DATA_ROW + ',$C' + FIRST_DATA_ROW + '>0)')
    .setBackground(OK_BG).setFontColor(OK_FG).setBold(true)
    .setRanges([qtyRange]).build();
  sh.setConditionalFormatRules([over, done]);

  /* ---- hairlines ---- */
  sh.getRange(FIRST_DATA_ROW, 1, rows.length, 10)
    .setBorder(null, null, null, null, null, true, HAIRLINE,
               SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(FIRST_DATA_ROW, COL.DSGN, rows.length, 1)
    .setBorder(null, true, null, null, null, null, RULE,
               SpreadsheetApp.BorderStyle.SOLID);

  /* ---- narrow split-screen geometry ---- */
  sh.setColumnWidth(COL.MODEL, 126);
  sh.setColumnWidth(COL.MAX, 28);
  sh.setColumnWidth(COL.QTY, 34);
  sh.setColumnWidth(COL.QMINUS, 24);
  sh.setColumnWidth(COL.QPLUS, 24);
  sh.setColumnWidth(COL.LEFT, 32);
  sh.setColumnWidth(COL.BAR, 44);
  sh.setColumnWidth(COL.DSGN, 30);
  sh.setColumnWidth(COL.DMINUS, 24);
  sh.setColumnWidth(COL.DPLUS, 24);
  sh.setRowHeight(1, 32);
  sh.setRowHeight(2, 26);
  sh.setRowHeight(3, 20);
  sh.setRowHeight(4, 6);
  sh.setRowHeight(HEAD_GROUP_ROW, 16);
  sh.setRowHeight(HEAD_COL_ROW, 16);
  for (var k = FIRST_DATA_ROW; k <= lastRow; k++) sh.setRowHeight(k, 21);

  sh.setFrozenRows(HEAD_COL_ROW);

  var maxCols = sh.getMaxColumns();
  if (maxCols > COL.FLAG) sh.deleteColumns(COL.FLAG + 1, maxCols - COL.FLAG);
  var maxRows = sh.getMaxRows();
  if (maxRows > lastRow) sh.deleteRows(lastRow + 1, maxRows - lastRow);

  sh.getRange('A1').activate();
  SpreadsheetApp.getUi().alert(
    'Tracker ready.\n\n' + dataRows.length + ' models  ·  target ' + TARGET +
    ' covers.\n\nReload the page once so the Tracker menu appears.');
}

/* ------------------------------------------------------------ interaction */

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Tracker')
    .addItem('Hide finished models', 'hideDone')
    .addItem('Show all models', 'showAll')
    .addSeparator()
    .addItem('Reset all counts to 0', 'resetAll')
    .addItem('Rebuild tracker', 'setup')
    .addToUi();
}

function onEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== SHEET_NAME) return;

  var row = e.range.getRow(), col = e.range.getColumn();
  if (row < FIRST_DATA_ROW) return;
  if (col !== COL.QMINUS && col !== COL.QPLUS &&
      col !== COL.DMINUS && col !== COL.DPLUS) return;
  if (sh.getRange(row, COL.FLAG).getValue() !== 'D') return;
  if (e.range.getValue() !== true) return;

  e.range.setValue(false);

  var target = (col === COL.QMINUS || col === COL.QPLUS) ? COL.QTY : COL.DSGN;
  var step = (col === COL.QPLUS || col === COL.DPLUS) ? 1 : -1;

  var cell = sh.getRange(row, target);
  var next = Number(cell.getValue()) + step;
  cell.setValue(next < 0 ? 0 : next);
}

function hideDone() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) return;
  var n = sh.getLastRow() - FIRST_DATA_ROW + 1;
  var vals = sh.getRange(FIRST_DATA_ROW, 1, n, COL.FLAG).getValues();
  sh.showRows(FIRST_DATA_ROW, n);
  for (var i = 0; i < vals.length; i++) {
    if (vals[i][COL.FLAG - 1] !== 'D') continue;
    var max = Number(vals[i][COL.MAX - 1]);
    if (max > 0 && Number(vals[i][COL.QTY - 1]) >= max) {
      sh.hideRows(FIRST_DATA_ROW + i);
    }
  }
}

function showAll() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) return;
  sh.showRows(FIRST_DATA_ROW, sh.getLastRow() - FIRST_DATA_ROW + 1);
}

function resetAll() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) return;
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Reset every count — covers and designs — back to 0?',
               ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var n = sh.getLastRow() - FIRST_DATA_ROW + 1;
  var flags = sh.getRange(FIRST_DATA_ROW, COL.FLAG, n, 1).getValues();
  for (var i = 0; i < flags.length; i++) {
    if (flags[i][0] !== 'D') continue;
    sh.getRange(FIRST_DATA_ROW + i, COL.QTY).setValue(0);
    sh.getRange(FIRST_DATA_ROW + i, COL.DSGN).setValue(0);
  }
}
