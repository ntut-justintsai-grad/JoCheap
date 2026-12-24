// Frozen copy of data/offers.json as committed on 2026-10-21.
// Tests that expect specific coupons, prices or dates read this file, so the
// weekly refresh of data/offers.json cannot break them. The live snapshot is
// validated separately by tools/check_trust.cjs, which has no fixed expectations.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
module.exports=JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'production_20261021.json.gz'))).toString('utf8'));
