// Run from the project root after refreshing src/data.js. No build dependencies.
const {gzipSync,gunzipSync} = require("node:zlib");
const fs = require("node:fs");
const assert = require("node:assert/strict");
global.window = {};
require("../src/data.js");
const {records,profiles} = window.DRAGONBALL_DATA;
const columns = Object.keys(records[0]).map(key => {
  const values = records.map(row => row[key]);
  const dict = [...new Set(values)];
  const lookup = new Map(dict.map((value,i) => [value,i]));
  const coded = [key,values.map(value => lookup.get(value)),dict];
  const raw = [key,values];
  return JSON.stringify(coded).length < JSON.stringify(raw).length ? coded : raw;
});
const data = gzipSync(JSON.stringify({columns,profiles}),{level:9});
const decoded = JSON.parse(gunzipSync(data));
const restored = Array.from({length:decoded.columns[0][1].length},()=>({}));
for (const [key,values,dict] of decoded.columns)
  values.forEach((v,i) => restored[i][key] = dict ? dict[v] : v);
assert.deepEqual({records:restored,profiles:decoded.profiles},window.DRAGONBALL_DATA);
fs.writeFileSync("src/roster.bin",data);
console.log(records.length,profiles.length,data.length);
