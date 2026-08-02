/**
 * Phone Cover Order Tracker — Seoni / Jabalpur
 * Initial inventory target: 1,100 covers across 74 models.
 *
 * SETUP
 *   1. Open a blank Google Sheet.
 *   2. Extensions > Apps Script. Delete anything there, paste this whole file.
 *   3. Save, then Run > setup. Authorize when prompted (one time).
 *   4. Return to the sheet. Reload once so the "Tracker" menu appears.
 *
 * USE
 *   Tick the "+1" box    -> adds 1 to Done, box clears itself.
 *   Type a number in Add -> adds that many to Done, cell clears itself.
 *                           Negative numbers subtract (e.g. -3 to correct).
 */

var SHEET_NAME = 'Cover Tracker';
var TARGET = 1100;

var COL = { MODEL: 1, MAX: 2, DONE: 3, LEFT: 4, PLUS: 5, ADD: 6, FLAG: 7 };
var FIRST_DATA_ROW = 5;

var INK = '#131822';
var INK2 = '#4E5969';
var INK3 = '#7C8798';
var RULE = '#C9D3E0';
var PAPER = '#FFFFFF';
var BAND = '#EEF2F7';
var OK_BG = '#E0EFEA';
var OK_FG = '#1B6553';
var WARN_BG = '#F7EADF';
var WARN_FG = '#A84A15';

/**
 * Model list, grouped by brand.
 * [brand, accent colour, [[model, max qty], ...]]
 * Quantities are allocated from local sales share and sum to 1,100.
 */
var DATA = [
  ['XIAOMI / REDMI', '#FF6900', [
    ['Redmi 14C', 38], ['Redmi 15C', 33],
    ['Redmi 13C', 26], ['Redmi 12', 18], ['Redmi 12C', 17],
    ['Redmi Note 14', 20], ['Redmi Note 13', 17], ['Redmi Note 14 SE', 13],
    ['Redmi Note 12', 11],
    ['Redmi A4 5G', 28], ['Redmi A5', 22],
    ['Redmi 9A', 13], ['Redmi 10', 9], ['Redmi 9', 8]
  ]],
  ['VIVO', '#415FFF', [
    ['vivo Y29 5G', 30], ['vivo Y39 5G', 22], ['vivo Y28 5G', 19],
    ['vivo Y19e', 24], ['vivo Y18', 20], ['vivo Y18e', 17],
    ['vivo Y16', 12], ['vivo Y21', 11], ['vivo Y20', 10],
    ['vivo Y33s', 9], ['vivo Y22', 8],
    ['vivo T4x 5G', 22], ['vivo T3x 5G', 18]
  ]],
  ['SAMSUNG', '#1428A0', [
    ['Galaxy A17 5G', 38], ['Galaxy A16 5G', 33],
    ['Galaxy A15 5G', 33], ['Galaxy A14 5G', 28],
    ['Galaxy M16 5G', 15], ['Galaxy F16 5G', 13], ['Galaxy M14 5G', 12],
    ['Galaxy A07 5G', 16], ['Galaxy A06', 14],
    ['Galaxy A13', 11], ['Galaxy A12', 9]
  ]],
  ['REALME', '#FFC915', [
    ['realme C75 5G', 16], ['realme C71', 14], ['Narzo 80 Lite', 11],
    ['realme C65', 9], ['realme C55', 8], ['realme C53', 7], ['Narzo N5x', 6]
  ]],
  ['OPPO', '#0B9C4A', [
    ['OPPO A5x 5G', 16], ['OPPO K13x 5G', 13], ['OPPO A3x', 12],
    ['OPPO A38', 9], ['OPPO A17', 8], ['OPPO A58', 7], ['OPPO A79', 6]
  ]],
  ['MIXED / WALK-INS', '#8C93A3', [
    ['Lava / new launches / odd requests', 51]
  ]],
  ['TRANSSION', '#E8632A', [
    ['itel A90', 15], ['Tecno Spark 40', 13], ['Infinix Smart 10', 12]
  ]],
  ['POCO', '#7B2FBF', [
    ['POCO M7 Pro 5G', 9], ['POCO M7', 8], ['POCO C75', 7], ['POCO M6', 6]
  ]],
  ['MOTOROLA', '#005B8F', [
    ['Moto G45 5G', 11], ['Moto G57', 10], ['Moto G85 5G', 9]
  ]],
  ['APPLE', '#4A4A4A', [
    ['iPhone 13', 12], ['iPhone 12', 11], ['iPhone 11', 10],
    ['iPhone 15', 9], ['iPhone 16', 9], ['iPhone 14', 9], ['iPhone 17', 8],
    ['iPhone 16e', 6], ['iPhone 14 Plus', 6],
    ['iPhone 13 Pro', 5], ['iPhone 14 Pro', 5]
  ]]
];

/* ------------------------------------------------------------------ setup */

function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (sh) ss.deleteSheet(sh);
  sh = ss.insertSheet(SHEET_NAME, 0);

  sh.setHiddenGridlines(true);

  // Title
  sh.getRange('A1:F1').merge()
    .setValue('COVER ORDER TRACKER')
    .setFontFamily('Arial').setFontSize(13).setFontWeight('bold')
    .setFontColor(INK).setVerticalAlignment('middle');

  // Live summary strip
  sh.getRange('A2').setValue('TARGET');
  sh.getRange('B2').setValue(TARGET);
  sh.getRange('C2').setValue('ORDERED');
  sh.getRange('E2').setValue('LEFT');

  // Column headers
  var head = ['MODEL', 'MAX', 'DONE', 'LEFT', '+1', 'ADD'];
  sh.getRange(4, 1, 1, 6).setValues([head])
    .setFontFamily('Roboto Mono').setFontSize(8).setFontWeight('bold')
    .setFontColor(INK3).setBackground(PAPER)
    .setBorder(null, null, true, null, null, null, RULE,
               SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(4, 2, 1, 5).setHorizontalAlignment('center');

  // Body
  var rows = [];
  var brandRows = [];
  var dataRows = [];
  var r = FIRST_DATA_ROW;

  for (var b = 0; b < DATA.length; b++) {
    var brand = DATA[b][0];
    var models = DATA[b][2];
    var start = r + 1;
    var end = r + models.length;

    rows.push([brand, '=SUM(B' + start + ':B' + end + ')',
               '=SUM(C' + start + ':C' + end + ')',
               '=B' + r + '-C' + r, '', '']);
    brandRows.push({ row: r, colour: DATA[b][1] });
    r++;

    for (var m = 0; m < models.length; m++) {
      rows.push([models[m][0], models[m][1], 0, '=B' + r + '-C' + r, false, '']);
      dataRows.push(r);
      r++;
    }
  }

  var lastRow = r - 1;
  sh.getRange(FIRST_DATA_ROW, 1, rows.length, 6).setValues(rows);

  // Summary formulas now that we know the extent
  var brandDoneCells = brandRows.map(function (x) { return 'C' + x.row; });
  sh.getRange('D2').setFormula('=' + brandDoneCells.join('+'));
  sh.getRange('F2').setFormula('=B2-D2');

  sh.getRange('A2:F2')
    .setFontFamily('Roboto Mono').setFontSize(9).setFontWeight('bold')
    .setVerticalAlignment('middle').setBackground(BAND)
    .setBorder(true, true, true, true, false, false, RULE,
               SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange('A2').setFontColor(INK3);
  sh.getRange('C2').setFontColor(INK3);
  sh.getRange('E2').setFontColor(INK3);
  sh.getRange('B2:F2').setHorizontalAlignment('center');
  sh.getRange('D2').setFontColor(OK_FG);
  sh.getRange('F2').setFontColor(WARN_FG);

  // Model column styling
  sh.getRange(FIRST_DATA_ROW, 1, rows.length, 1)
    .setFontFamily('Arial').setFontSize(9).setFontColor(INK);
  sh.getRange(FIRST_DATA_ROW, 2, rows.length, 5)
    .setFontFamily('Roboto Mono').setFontSize(9)
    .setHorizontalAlignment('center');

  // Brand band rows
  for (var i = 0; i < brandRows.length; i++) {
    var br = brandRows[i].row;
    sh.getRange(br, 1, 1, 6)
      .setBackground(BAND).setFontWeight('bold').setFontColor(INK)
      .setBorder(true, null, true, null, null, null, RULE,
                 SpreadsheetApp.BorderStyle.SOLID);
    sh.getRange(br, 1).setFontFamily('Arial').setFontSize(9);
    sh.getRange(br, 1)
      .setBorder(null, true, null, null, null, null, brandRows[i].colour,
                 SpreadsheetApp.BorderStyle.SOLID_THICK);
    sh.getRange(br, 5, 1, 2).setBackground('#E3E9F1');
  }

  // Checkboxes + hidden data-row flag
  for (var j = 0; j < dataRows.length; j++) {
    sh.getRange(dataRows[j], COL.PLUS).insertCheckboxes();
    sh.getRange(dataRows[j], COL.FLAG).setValue('D');
  }
  sh.hideColumns(COL.FLAG);

  // Protect computed columns from stray typing
  sh.getRange(FIRST_DATA_ROW, COL.LEFT, rows.length, 1).setFontColor(INK2);

  // Conditional formatting on DONE
  var body = sh.getRange(FIRST_DATA_ROW, COL.DONE, rows.length, 1);
  var complete = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND($G' + FIRST_DATA_ROW + '="D",$C' +
                          FIRST_DATA_ROW + '>=$B' + FIRST_DATA_ROW + ',$C' +
                          FIRST_DATA_ROW + '>0)')
    .setBackground(OK_BG).setFontColor(OK_FG).setBold(true)
    .setRanges([body]).build();
  var over = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND($G' + FIRST_DATA_ROW + '="D",$C' +
                          FIRST_DATA_ROW + '>$B' + FIRST_DATA_ROW + ')')
    .setBackground(WARN_BG).setFontColor(WARN_FG).setBold(true)
    .setRanges([body]).build();
  sh.setConditionalFormatRules([over, complete]);

  // Row separators
  sh.getRange(FIRST_DATA_ROW, 1, rows.length, 6)
    .setBorder(null, null, null, null, null, true, '#EEF2F7',
               SpreadsheetApp.BorderStyle.SOLID);

  // Narrow layout for a split-screen panel
  sh.setColumnWidth(COL.MODEL, 176);
  sh.setColumnWidth(COL.MAX, 44);
  sh.setColumnWidth(COL.DONE, 48);
  sh.setColumnWidth(COL.LEFT, 44);
  sh.setColumnWidth(COL.PLUS, 32);
  sh.setColumnWidth(COL.ADD, 44);
  sh.setRowHeight(1, 30);
  sh.setRowHeight(2, 24);
  sh.setRowHeight(3, 6);
  for (var k = FIRST_DATA_ROW; k <= lastRow; k++) sh.setRowHeight(k, 21);

  // Keep the summary and headers visible while scrolling the list
  sh.setFrozenRows(4);

  // Trim unused space so nothing scrolls sideways
  var maxCols = sh.getMaxColumns();
  if (maxCols > 7) sh.deleteColumns(8, maxCols - 7);
  var maxRows = sh.getMaxRows();
  if (maxRows > lastRow) sh.deleteRows(lastRow + 1, maxRows - lastRow);

  sh.getRange('A1').activate();
  SpreadsheetApp.getUi().alert(
    'Tracker ready.\n\n' + dataRows.length + ' models, target ' + TARGET +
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

/**
 * Collapses every model already at or above its max, so the list gets
 * shorter as the order progresses. Brand rows stay visible.
 */
function hideDone() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) return;
  var last = sh.getLastRow();
  var n = last - FIRST_DATA_ROW + 1;
  var vals = sh.getRange(FIRST_DATA_ROW, 1, n, COL.FLAG).getValues();

  sh.showRows(FIRST_DATA_ROW, n);
  for (var i = 0; i < vals.length; i++) {
    var isData = vals[i][COL.FLAG - 1] === 'D';
    var done = Number(vals[i][COL.DONE - 1]);
    var max = Number(vals[i][COL.MAX - 1]);
    if (isData && max > 0 && done >= max) sh.hideRows(FIRST_DATA_ROW + i);
  }
}

function showAll() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) return;
  sh.showRows(FIRST_DATA_ROW, sh.getLastRow() - FIRST_DATA_ROW + 1);
}

function onEdit(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== SHEET_NAME) return;

  var row = e.range.getRow();
  var col = e.range.getColumn();
  if (row < FIRST_DATA_ROW) return;
  if (col !== COL.PLUS && col !== COL.ADD) return;
  if (sh.getRange(row, COL.FLAG).getValue() !== 'D') return;

  var step = 0;
  if (col === COL.PLUS) {
    if (e.range.getValue() !== true) return;
    step = 1;
    e.range.setValue(false);
  } else {
    var typed = e.range.getValue();
    if (typed === '' || typed === null) return;
    step = Number(typed);
    e.range.clearContent();
    if (!step || isNaN(step)) return;
  }

  var cell = sh.getRange(row, COL.DONE);
  var next = Number(cell.getValue()) + step;
  cell.setValue(next < 0 ? 0 : next);
}

function resetAll() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh) return;
  var ui = SpreadsheetApp.getUi();
  var answer = ui.alert('Reset every model count back to 0?',
                        ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;

  var last = sh.getLastRow();
  var flags = sh.getRange(FIRST_DATA_ROW, COL.FLAG,
                          last - FIRST_DATA_ROW + 1, 1).getValues();
  for (var i = 0; i < flags.length; i++) {
    if (flags[i][0] === 'D') sh.getRange(FIRST_DATA_ROW + i, COL.DONE).setValue(0);
  }
}
